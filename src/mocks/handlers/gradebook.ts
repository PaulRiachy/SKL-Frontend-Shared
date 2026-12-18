// §6i Teacher gradebook handlers (spec-grades.md #41–#48, spec-screens #51–#55; C31, ADR-039). Teachers of the
// class only (403 CLASS_NOT_ASSIGNED). One gradebook per class + the teacher's subject + term (`db.gradebooks`; a
// class with no seed gets an empty one). The real server stores averages from a job; the mock works them out
// the same way (spec rules): an assessment average = mean mark /20 of the marked students; a student's term
// average = weightPct-weighted mark /20 over PUBLISHED, marked work; absent ≠ 0 (left out); the class average =
// mean of the student averages. #43 `classAverage` and #46 `updatedAssessmentAvg` are raw points (prototype
// "14.3 /20" on the assessment's own scale, ADR-039).
// Every change writes through: the class's full students get their `db.grades` subject rebuilt (so #14/#15
// show it once published), and `db.classStats` (#107/#108 class average + published count) follows.
// Error codes are ours (ADR-039): TERM_LOCKED, ASSESSMENT_TITLE_EXISTS, ASSESSMENT_WEIGHT_BUDGET_EXCEEDED, MAX_BELOW_SCORE, NOT_A_DRAFT,
// SCORE_OUT_OF_RANGE, SCORE_CONFLICT (errors scenario only), ASSESSMENT_NO_SCORES, REPORT_CARD_LOCKED (the mock uses the
// term lock as its stand-in for "report cards locked").
import { endpoints } from '../../api/endpoints';
import { problem, registerMockHandler, type MockResult } from '../../api/transport/mockRegistry';
import {
  ASSESSMENT_TITLE_MAX,
  ASSESSMENT_TYPES,
  SCORE_FEEDBACK_MAX,
  type AssessmentDetail,
  type AssessmentType,
  type ClassGradebook,
  type CreateAssessmentRequest,
  type GradebookAssessment,
  type UpdateAssessmentRequest,
  type UpdatedAssessment,
} from '../../api/types/grades';
import { mentionFor } from '../../utils/format';
import { withCaller } from '../auth';
import { mockClock } from '../clock';
import { db, find, nextId } from '../db';
import { isEmpty } from '../scenarios';
import { courseIdFor } from './teacherClasses';
import type { SeedGradebook, SeedGradebookAssessment } from '../seed/gradebook';
import type { SeedUser } from '../seed/types';

const round1 = (n: number) => Math.round(n * 10) / 10;
const WEIGHT_TOTAL = 100;
const MAX_SCORE_CAP = 1000;

// ---- maths --------------------------------------------------------------------------------------

/** Marked (a score, not absent) rows of one assessment. */
function marked(book: SeedGradebook, assessmentId: string): number[] {
  return Object.values(book.scores[assessmentId] ?? {})
    .filter(s => !s.isAbsent && s.score !== null)
    .map(s => s.score as number);
}

/** Unrounded mean raw score, or null when nobody is marked. */
function rawAverage(book: SeedGradebook, a: SeedGradebookAssessment): number | null {
  const rows = marked(book, a.id);
  return rows.length ? rows.reduce((s, v) => s + v, 0) / rows.length : null;
}

/** Unrounded weighted term average /20 over published, marked work. */
export function studentTermAverage(book: SeedGradebook, studentId: string): number | null {
  let sum = 0;
  let weight = 0;
  for (const a of book.assessments) {
    const row = book.scores[a.id]?.[studentId];
    if (a.status !== 'published' || !row || row.isAbsent || row.score === null) {
      continue;
    }
    sum += (row.score / a.maxScore) * 20 * a.weightPct;
    weight += a.weightPct;
  }
  return weight ? sum / weight : null;
}

/** Unrounded class average /20 (mean of the student averages), or null. */
export function classTermAverage(book: SeedGradebook): number | null {
  const avgs = (db.rosters[book.classId] ?? [])
    .map(r => studentTermAverage(book, r.studentId))
    .filter((v): v is number => v !== null);
  return avgs.length ? avgs.reduce((s, v) => s + v, 0) / avgs.length : null;
}

// ---- lookups ------------------------------------------------------------------------------------

function isTeacher(user: SeedUser): boolean {
  return user.roles.includes('teacher');
}

/** The teacher's course (class + subject) named by `classCourseId`, or a problem (C43: it is required). */
function assignmentOf(
  user: SeedUser,
  classId: string,
  classCourseId: unknown,
): { subjectCode: string } | { error: MockResult<never> } {
  if (!isTeacher(user)) {
    return { error: problem(403, 'FORBIDDEN', 'Teachers only') };
  }
  if (!find.class(classId)) {
    return { error: problem(404, 'NOT_FOUND', 'Unknown class') };
  }
  if (typeof classCourseId !== 'string' || !classCourseId) {
    return { error: problem(400, 'INVALID_FIELDS', 'classCourseId is required', { classCourseId: ['Required.'] }) };
  }
  const a = db.teachingAssignments.find(
    x => x.teacherId === user.id && x.classId === classId && courseIdFor(x.classId, x.subjectCode) === classCourseId,
  );
  return a ? { subjectCode: a.subjectCode } : { error: problem(403, 'CLASS_NOT_ASSIGNED', 'You do not teach this class') };
}

// ---- edit tokens (C43) --------------------------------------------------------------------------
// The real server hands out one opaque token per score row (`<scoreId>.<version>`, or `not-created`). The mock keeps
// a version per assessment + student: a write needs the current token, then bumps it.

const scoreVersions = new Map<string, number>();
const versionKey = (assessmentId: string, studentId: string) => `${assessmentId}|${studentId}`;

function tokenFor(assessmentId: string, studentId: string, hasRow: boolean): string {
  const version = scoreVersions.get(versionKey(assessmentId, studentId));
  return hasRow || version !== undefined ? `sc-${assessmentId}-${studentId}.${(version ?? 0).toString(16).padStart(8, '0')}` : 'not-created';
}

/** Test hook: another teacher edits the row, so the token the phone holds goes stale. */
export function bumpScoreVersion(assessmentId: string, studentId: string): void {
  const k = versionKey(assessmentId, studentId);
  scoreVersions.set(k, (scoreVersions.get(k) ?? 0) + 1);
}

/** The gradebook of a class + subject + term; created empty on first use. */
function bookFor(classId: string, subjectCode: string, termId: string): SeedGradebook {
  let book = db.gradebooks.find(b => b.classId === classId && b.subjectCode === subjectCode && b.termId === termId);
  if (!book) {
    book = { classId, subjectCode, termId, assessments: [], scores: {} };
    db.gradebooks.push(book);
  }
  return book;
}

type Found = { book: SeedGradebook; assessment: SeedGradebookAssessment };

/** An assessment of a class the caller teaches (that subject), or a problem. */
function ownAssessment(user: SeedUser, id: string): Found | { error: MockResult<never> } {
  if (!isTeacher(user)) {
    return { error: problem(403, 'FORBIDDEN', 'Teachers only') };
  }
  for (const book of db.gradebooks) {
    const assessment = book.assessments.find(a => a.id === id);
    if (assessment) {
      const mine = db.teachingAssignments.some(
        x => x.teacherId === user.id && x.classId === book.classId && x.subjectCode === book.subjectCode,
      );
      return mine ? { book, assessment } : { error: problem(403, 'CLASS_NOT_ASSIGNED', 'You do not teach this class') };
    }
  }
  return { error: problem(404, 'NOT_FOUND', 'Unknown assessment') };
}

function termLocked(termId: string): boolean {
  return db.terms.find(t => t.termId === termId)?.isLocked ?? false;
}

const locked = () => problem(409, 'TERM_LOCKED', 'This term is locked');

// ---- write-through ------------------------------------------------------------------------------

/** Rebuilds the subject's assessments in `db.grades` for the class's full students, and the class stats. */
function syncBook(book: SeedGradebook): void {
  for (const row of db.rosters[book.classId] ?? []) {
    const subject = db.grades[row.studentId]?.[book.termId]?.find(s => s.code === book.subjectCode);
    if (!subject) {
      continue;
    }
    subject.assessments = book.assessments.map(a => {
      const s = book.scores[a.id]?.[row.studentId];
      return {
        id: a.id,
        name: a.title,
        type: a.type,
        max: a.maxScore,
        weightPct: a.weightPct,
        date: a.date,
        score: s && !s.isAbsent ? s.score : null,
        ...(a.status === 'draft' ? { draft: true } : {}),
      };
    });
  }
  const stats = db.classStats[book.classId];
  if (stats && book.termId === db.school.activeTermId) {
    const avg = classTermAverage(book);
    stats.classAvg = avg === null ? null : round1(avg);
    stats.publishedAssessments = book.assessments.filter(a => a.status === 'published').length;
  }
}

// ---- validation ---------------------------------------------------------------------------------

type Fields = Partial<CreateAssessmentRequest>;

/** Field checks shared by #42 and #44 (only the fields present). */
function invalidFields(body: Fields): MockResult<never> | null {
  const errors: Record<string, string[]> = {};
  if (body.title !== undefined && (typeof body.title !== 'string' || !body.title.trim() || body.title.trim().length > ASSESSMENT_TITLE_MAX)) {
    errors.title = [`1–${ASSESSMENT_TITLE_MAX} characters.`];
  }
  if (body.type !== undefined && !ASSESSMENT_TYPES.includes(body.type as AssessmentType)) {
    errors.type = [`One of ${ASSESSMENT_TYPES.join(', ')}.`];
  }
  if (body.maxScore !== undefined && (typeof body.maxScore !== 'number' || !(body.maxScore > 0) || body.maxScore > MAX_SCORE_CAP)) {
    errors.maxScore = [`Above 0, at most ${MAX_SCORE_CAP}.`];
  }
  if (body.weightPct !== undefined && (typeof body.weightPct !== 'number' || !(body.weightPct > 0) || body.weightPct > WEIGHT_TOTAL)) {
    errors.weightPct = ['Above 0, at most 100.'];
  }
  if (body.termId !== undefined && !db.terms.some(t => t.termId === body.termId)) {
    errors.termId = ['Unknown term.'];
  }
  return Object.keys(errors).length ? problem(400, 'INVALID_FIELDS', 'Check the fields', errors) : null;
}

function duplicateTitle(book: SeedGradebook, title: string, exceptId?: string): boolean {
  const t = title.trim().toLocaleLowerCase();
  return book.assessments.some(a => a.id !== exceptId && a.title.trim().toLocaleLowerCase() === t);
}

function weightUsed(book: SeedGradebook, exceptId?: string): number {
  return book.assessments.filter(a => a.id !== exceptId).reduce((s, a) => s + a.weightPct, 0);
}

const overWeight = (used: number) =>
  problem(422, 'ASSESSMENT_WEIGHT_BUDGET_EXCEEDED', `The term's weights would add up to more than 100% (${used}% already used)`);

// ---- responses ----------------------------------------------------------------------------------

function gradebookBody(book: SeedGradebook): ClassGradebook {
  const roster = db.rosters[book.classId] ?? [];
  const assessments: GradebookAssessment[] = book.assessments.map(a => {
    const rows = marked(book, a.id);
    const avg20 = rows.length ? rows.reduce((s, v) => s + (v / a.maxScore) * 20, 0) / rows.length : null;
    return {
      id: a.id,
      title: a.title,
      type: a.type,
      maxScore: a.maxScore,
      weightPct: a.weightPct,
      status: a.status,
      avg: avg20 === null ? null : round1(avg20),
      source: a.source,
    };
  });
  const classAvg = classTermAverage(book);
  return {
    isTermLocked: termLocked(book.termId),
    classAvg: classAvg === null ? null : round1(classAvg),
    mention: classAvg === null ? null : mentionFor(round1(classAvg)),
    publishedCount: book.assessments.filter(a => a.status === 'published').length,
    totalCount: book.assessments.length,
    assessments,
    students: roster.map(r => {
      const avg = studentTermAverage(book, r.studentId);
      return {
        studentId: r.studentId,
        fullName: r.fullName,
        termAvg: avg === null ? null : round1(avg),
        mention: avg === null ? null : mentionFor(round1(avg)),
        breakdown: book.assessments.map(a => {
          const s = book.scores[a.id]?.[r.studentId];
          return { assessmentId: a.id, score: s && !s.isAbsent ? s.score : null, maxScore: a.maxScore, isAbsent: s?.isAbsent ?? false };
        }),
      };
    }),
  };
}

function detailBody({ book, assessment: a }: Found): AssessmentDetail {
  const roster = db.rosters[book.classId] ?? [];
  const avg = rawAverage(book, a);
  return {
    id: a.id,
    title: a.title,
    termId: book.termId,
    type: a.type,
    maxScore: a.maxScore,
    weightPct: a.weightPct,
    source: a.source,
    status: a.status,
    classAverage: avg === null ? null : round1(avg),
    gradedCount: marked(book, a.id).length,
    totalStudents: roster.length,
    scores: roster.map(r => {
      const s = book.scores[a.id]?.[r.studentId];
      return {
        studentId: r.studentId,
        fullName: r.fullName,
        score: s && !s.isAbsent ? s.score : null,
        isAbsent: s?.isAbsent ?? false,
        feedback: s?.feedback ?? null,
        editToken: tokenFor(a.id, r.studentId, !!s),
      };
    }),
  };
}

// ---- handlers -----------------------------------------------------------------------------------

export function registerGradebookHandlers(): void {
  // #41
  registerMockHandler(endpoints.gradebook.forClass, req =>
    withCaller<ClassGradebook>(req, user => {
      const classId = String(req.path.classId ?? '');
      const own = assignmentOf(user, classId, req.query.classCourseId);
      if ('error' in own) {
        return own.error;
      }
      const termId = req.query.termId ? String(req.query.termId) : db.school.activeTermId;
      if (!db.terms.some(t => t.termId === termId)) {
        return problem(404, 'NOT_FOUND', 'Unknown term');
      }
      if (isEmpty(req)) {
        return {
          body: { isTermLocked: termLocked(termId), classAvg: null, mention: null, publishedCount: 0, totalCount: 0, assessments: [], students: [] },
        };
      }
      return { body: gradebookBody(bookFor(classId, own.subjectCode, termId)) };
    }),
  );

  // #42
  registerMockHandler(
    endpoints.gradebook.createAssessment,
    req =>
      withCaller(req, user => {
        const classId = String(req.path.classId ?? '');
        const created = (req.body ?? {}) as Fields & { classCourseId?: string };
        const own = assignmentOf(user, classId, created.classCourseId);
        if ('error' in own) {
          return own.error;
        }
        const body = created as Fields;
        if (body.title === undefined || body.type === undefined || body.termId === undefined || body.maxScore === undefined || body.weightPct === undefined) {
          return problem(400, 'INVALID_FIELDS', 'title, type, termId, maxScore and weightPct are required');
        }
        const invalid = invalidFields(body);
        if (invalid) {
          return invalid;
        }
        if (body.termId !== db.school.activeTermId) {
          return problem(422, 'ASSESSMENT_ACTIVE_TERM_REQUIRED', 'Select the active academic term.');
        }
        if (termLocked(body.termId)) {
          return locked();
        }
        const book = bookFor(classId, own.subjectCode, body.termId);
        if (duplicateTitle(book, body.title)) {
          return problem(409, 'ASSESSMENT_TITLE_EXISTS', 'An assessment with this title already exists this term');
        }
        const used = weightUsed(book);
        if (used + body.weightPct > WEIGHT_TOTAL) {
          return overWeight(used);
        }
        const id = nextId('asm');
        book.assessments.push({
          id,
          title: body.title.trim(),
          type: body.type,
          maxScore: body.maxScore,
          weightPct: body.weightPct,
          date: mockClock.now().toISOString().slice(0, 10),
          status: 'draft',
          source: 'manual',
          publishedAt: null,
        });
        book.scores[id] = {};
        syncBook(book);
        return { status: 201, body: { id, status: 'draft' as const } };
      }),
    { onErrorScenario: () => overWeight(90) },
  );

  // #43
  registerMockHandler(endpoints.gradebook.assessment, req =>
    withCaller<AssessmentDetail>(req, user => {
      const found = ownAssessment(user, String(req.path.id ?? ''));
      return 'error' in found ? found.error : { body: detailBody(found) };
    }),
  );

  // #44
  registerMockHandler(
    endpoints.gradebook.updateAssessment,
    req =>
      withCaller<UpdatedAssessment>(req, user => {
        const found = ownAssessment(user, String(req.path.id ?? ''));
        if ('error' in found) {
          return found.error;
        }
        const { book, assessment: a } = found;
        const body = (req.body ?? {}) as UpdateAssessmentRequest;
        const invalid = invalidFields(body);
        if (invalid) {
          return invalid;
        }
        const targetTerm = body.termId ?? book.termId;
        if (termLocked(book.termId) || termLocked(targetTerm)) {
          return locked();
        }
        const target = targetTerm === book.termId ? book : bookFor(book.classId, book.subjectCode, targetTerm);
        if (body.title !== undefined && duplicateTitle(target, body.title, a.id)) {
          return problem(409, 'ASSESSMENT_TITLE_EXISTS', 'An assessment with this title already exists this term');
        }
        const used = weightUsed(target, a.id);
        if ((body.weightPct !== undefined || target !== book) && used + (body.weightPct ?? a.weightPct) > WEIGHT_TOTAL) {
          return overWeight(used);
        }
        if (body.maxScore !== undefined && marked(book, a.id).some(v => v > (body.maxScore as number))) {
          return problem(422, 'MAX_BELOW_SCORE', 'A student already has a higher score than this maximum');
        }
        const changed: UpdatedAssessment = { id: a.id };
        if (body.title !== undefined) {
          a.title = body.title.trim();
          changed.title = a.title;
        }
        if (body.type !== undefined) {
          a.type = body.type;
          changed.type = a.type;
        }
        if (body.maxScore !== undefined) {
          a.maxScore = body.maxScore;
          changed.maxScore = a.maxScore;
        }
        if (body.weightPct !== undefined) {
          a.weightPct = body.weightPct;
          changed.weightPct = a.weightPct;
        }
        if (target !== book) {
          book.assessments = book.assessments.filter(x => x.id !== a.id);
          target.assessments.push(a);
          target.scores[a.id] = book.scores[a.id] ?? {};
          delete book.scores[a.id];
          changed.termId = targetTerm;
          syncBook(book);
        }
        syncBook(target);
        return { body: changed };
      }),
    { onErrorScenario: locked },
  );

  // #45
  registerMockHandler(
    endpoints.gradebook.deleteAssessment,
    req =>
      withCaller(req, user => {
        const found = ownAssessment(user, String(req.path.id ?? ''));
        if ('error' in found) {
          return found.error;
        }
        const { book, assessment: a } = found;
        if (termLocked(book.termId)) {
          return locked();
        }
        if (a.status !== 'draft') {
          return problem(409, 'NOT_A_DRAFT', 'Only drafts can be deleted');
        }
        book.assessments = book.assessments.filter(x => x.id !== a.id);
        delete book.scores[a.id];
        syncBook(book);
        return { status: 204, body: undefined };
      }),
    { onErrorScenario: () => problem(409, 'NOT_A_DRAFT', 'Only drafts can be deleted') },
  );

  // #46
  registerMockHandler(
    endpoints.gradebook.setScore,
    req =>
      withCaller(req, user => {
        const found = ownAssessment(user, String(req.path.id ?? ''));
        if ('error' in found) {
          return found.error;
        }
        const { book, assessment: a } = found;
        const studentId = String(req.path.studentId ?? '');
        if (!(db.rosters[book.classId] ?? []).some(r => r.studentId === studentId)) {
          return problem(404, 'NOT_FOUND', 'Student not in this class');
        }
        if (termLocked(book.termId)) {
          return locked();
        }
        const body = (req.body ?? {}) as { score?: unknown; isAbsent?: unknown; feedback?: unknown; editToken?: unknown };
        if (typeof body.editToken !== 'string' || !body.editToken) {
          return problem(400, 'INVALID_FIELDS', 'Provide a student and a valid edit token.', { editToken: ['Required.'] });
        }
        const existing = book.scores[a.id]?.[studentId];
        if (body.editToken !== tokenFor(a.id, studentId, !!existing)) {
          return problem(409, 'SCORE_CONFLICT', 'The score was changed. Refresh it before saving again.');
        }
        const isAbsent = body.isAbsent === true;
        const score = body.score === undefined || body.score === null ? null : body.score;
        if (score !== null && (typeof score !== 'number' || !Number.isFinite(score))) {
          return problem(400, 'INVALID_FIELDS', 'score must be a number or null', { score: ['A number or null.'] });
        }
        if (typeof score === 'number' && (score < 0 || score > a.maxScore)) {
          return problem(422, 'SCORE_OUT_OF_RANGE', `The score must be between 0 and ${a.maxScore}`);
        }
        const feedback = typeof body.feedback === 'string' && body.feedback.trim() ? body.feedback.trim() : null;
        if (feedback && feedback.length > SCORE_FEEDBACK_MAX) {
          return problem(400, 'INVALID_FIELDS', 'Feedback too long', { feedback: [`At most ${SCORE_FEEDBACK_MAX} characters.`] });
        }
        const rows = (book.scores[a.id] ??= {});
        if (score === null && !isAbsent && !feedback) {
          delete rows[studentId];
        } else {
          // Absent is not 0: an absent student has no score.
          rows[studentId] = { score: isAbsent ? null : score, isAbsent, feedback };
        }
        bumpScoreVersion(a.id, studentId);
        syncBook(book);
        const avg = rawAverage(book, a);
        const term = studentTermAverage(book, studentId);
        return {
          body: {
            updatedAssessmentAvg: avg === null ? null : round1(avg),
            updatedStudentTermAvg: term === null ? null : round1(term),
            mention: term === null ? null : mentionFor(round1(term)),
          },
        };
      }),
    { onErrorScenario: () => problem(409, 'SCORE_CONFLICT', 'The score was changed. Refresh it before saving again.') },
  );

  // #47
  registerMockHandler(
    endpoints.gradebook.publish,
    req =>
      withCaller(req, user => {
        const found = ownAssessment(user, String(req.path.id ?? ''));
        if ('error' in found) {
          return found.error;
        }
        const { book, assessment: a } = found;
        const body = (req.body ?? {}) as { publish?: unknown };
        if (typeof body.publish !== 'boolean') {
          return problem(400, 'INVALID_FIELDS', 'publish must be true or false');
        }
        if (termLocked(book.termId)) {
          return problem(409, 'REPORT_CARD_LOCKED', 'Report cards for this term are locked');
        }
        if (body.publish && !marked(book, a.id).length) {
          return problem(422, 'ASSESSMENT_NO_SCORES', 'Enter at least one score before publishing');
        }
        let notificationsQueued = 0;
        const wasPublished = a.status === 'published';
        a.status = body.publish ? 'published' : 'draft';
        a.publishedAt = body.publish ? (wasPublished ? a.publishedAt : mockClock.now().toISOString()) : null;
        if (body.publish && !wasPublished) {
          // "Grades posted": each student of the class and their guardians (roster-only rows count one guardian).
          const at = mockClock.now().toISOString();
          const subject = find.subject(book.subjectCode)?.name ?? book.subjectCode;
          for (const r of db.rosters[book.classId] ?? []) {
            const student = find.student(r.studentId);
            const links = student ? db.guardianLinks.filter(l => l.studentId === student.id) : [];
            notificationsQueued += 1 + (student ? links.length : 1);
            if (!student) {
              continue;
            }
            const first = student.firstName;
            const recipients = [student.userId, ...links.map(l => l.parentUserId)];
            for (const userId of recipients) {
              db.notifications.unshift({
                id: nextId('ntf'),
                userId,
                type: 'grade',
                title: 'Grades posted',
                text: userId === student.userId ? `${subject}: ${a.title}` : `${first} · ${subject}: ${a.title}`,
                studentId: student.id,
                target: { screen: 'Grades', params: null },
                read: false,
                at,
              });
            }
          }
        }
        syncBook(book);
        return { body: { status: a.status, publishedAt: a.publishedAt, notificationsQueued } };
      }),
    { onErrorScenario: () => problem(422, 'ASSESSMENT_NO_SCORES', 'Enter at least one score before publishing') },
  );

  // #48 (C43): the CSV itself (`text/csv`). Columns: student, score, absent, feedback.
  registerMockHandler(endpoints.gradebook.export, req =>
    withCaller(req, user => {
      const found = ownAssessment(user, String(req.path.id ?? ''));
      if ('error' in found) {
        return found.error;
      }
      if (req.query.format !== 'csv') {
        return problem(400, 'INVALID_FIELDS', 'Use format=csv for assessment export.');
      }
      const { book, assessment: a } = found;
      const cell = (v: string | number | null) => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const lines = [['Student', 'Score', 'Absent', 'Feedback'].map(cell).join(',')];
      for (const r of db.rosters[book.classId] ?? []) {
        const s = book.scores[a.id]?.[r.studentId];
        lines.push([cell(r.fullName), cell(s && !s.isAbsent ? s.score : null), cell(s?.isAbsent ? 'yes' : 'no'), cell(s?.feedback ?? null)].join(','));
      }
      return { body: lines.join('\r\n') + '\r\n' };
    }),
  );
}
