// §6j Teacher report-card handlers (spec-report-cards.md #53–#55, #50/#51 teacher variants; C32, ADR-040).
// - #53 checklist: teachers of the class only (403 CLASS_NOT_ASSIGNED); statuses draft → commented → submitted → approved.
// - #54 comments: own subject for any teacher of the class; the general comment, conduct and effort are the
//   homeroom teacher's (403 NOT_HOMEROOM, ours). 409 ALREADY_SUBMITTED once submitted or approved. A save moves the
//   card between draft and commented (commented = every comment the caller owes is written).
// - #55 submit: 422 REPORT_CARD_INCOMPLETE (field errors) or MARKS_NOT_PUBLISHED, 409 ALREADY_SUBMITTED.
// - #50 (T) is the released-snapshot shape plus flat teacher fields (status, isHomeroom, subjectComment, homeroomComment, editableSubjectIds, C43); #51 (T) is a draft-watermarked PDF until approval.
// Marks are deterministic (`seedAverage`, `seedMark`) so list, editor and rank agree. Codes are ours (ADR-040).
import { endpoints } from '../../api/endpoints';
import { problem, registerMockHandler, type MockResult } from '../../api/transport/mockRegistry';
import {
  REPORT_COMMENT_MAX,
  type ClassReportCardRow,
  type ClassReportCards,
  type ReportCard,
  type ReportCardPdf,
  type ReportCardStatus,
  type SubmitReportCardResponse,
  type UpdateCommentsResponse,
} from '../../api/types/reportCards';
import type { Locale } from '../../api/types/common';
import { mentionFor, mentionWire, parseMention } from '../../utils/format';
import { withCaller } from '../auth';
import { mockClock } from '../clock';
import { db, find } from '../db';
import { listOrEmpty } from '../scenarios';
import { COORDINATOR_NAME, SUBJECT_CLASS_AVG, seedAverage, seedMark, teacherCardId, type SeedTeacherCard } from '../seed/teacherReportCards';
import type { SeedUser } from '../seed/types';
import { localeOf } from './access';
import { REPORT_TERM_LABEL } from './termLabels';
import { subjectIdFor } from './teacherClasses';

/** Comments are due on this school date (prototype "Fri 4 Dec"). */
const COMMENTS_DUE_AT = '2026-12-04';
const SCHOOL_DAYS = 33;
const PDF_LINK_TTL_MS = 10 * 60 * 1000;

const round1 = (n: number) => Math.round(n * 10) / 10;

// ---- lookups --------------------------------------------------------------------------------------

/** `subjectCodes` = every subject the caller teaches in this class (C43: two is possible); `subjectCode` = the first. */
type Access = { classId: string; subjectCode: string; subjectCodes: string[]; isHomeroom: boolean };

function accessOf(user: SeedUser, classId: string): Access | { error: MockResult<never> } {
  if (!user.roles.includes('teacher')) {
    return { error: problem(403, 'FORBIDDEN', 'Teachers only') };
  }
  const cls = find.class(classId);
  if (!cls) {
    return { error: problem(404, 'NOT_FOUND', 'Unknown class') };
  }
  const mine = db.teachingAssignments.filter(x => x.teacherId === user.id && x.classId === classId);
  if (!mine.length) {
    return { error: problem(403, 'CLASS_NOT_ASSIGNED', 'You do not teach this class') };
  }
  return { classId, subjectCode: mine[0].subjectCode, subjectCodes: mine.map(a => a.subjectCode), isHomeroom: cls.homeroomTeacherId === user.id };
}

/** The draft row of a student, created empty on first use. */
function cardRow(classId: string, studentId: string): SeedTeacherCard {
  const termId = db.school.activeTermId;
  let row = db.teacherReportCards.find(c => c.classId === classId && c.studentId === studentId && c.termId === termId);
  if (!row) {
    row = {
      classId,
      termId,
      studentId,
      status: 'draft',
      subjectComments: {},
      homeroomComment: '',
      conduct: null,
      effort: null,
      approvedBy: null,
    };
    db.teacherReportCards.push(row);
  }
  return row;
}

/** A card id → its class and student (only students on a class roster have one). */
function resolveCard(reportCardId: string): { classId: string; studentId: string; fullName: string } | null {
  for (const [classId, roster] of Object.entries(db.rosters)) {
    const hit = roster.find(r => teacherCardId(classId, r.studentId) === reportCardId);
    if (hit) {
      return { classId, studentId: hit.studentId, fullName: hit.fullName };
    }
  }
  return null;
}

/** Roster rows with the average, rank and class size (rank 1 = best; ties share the better rank). */
export function ranked(classId: string) {
  const rows = (db.rosters[classId] ?? []).map(r => ({ ...r, avg: seedAverage(classId, r.studentId, r.fullName) }));
  return rows.map(r => ({
    ...r,
    rank: 1 + rows.filter(o => o.avg > r.avg).length,
    classSize: rows.length,
  }));
}

/** Subjects of a class in the SUBJECTS order, with their teacher. */
function classSubjects(classId: string) {
  const order = db.subjects.map(s => s.code);
  return db.teachingAssignments
    .filter(a => a.classId === classId)
    .sort((a, b) => order.indexOf(a.subjectCode) - order.indexOf(b.subjectCode))
    .map(a => ({
      code: a.subjectCode,
      name: find.subject(a.subjectCode)?.name ?? a.subjectCode,
      teacher: find.user(a.teacherId)?.displayName ?? '',
    }));
}

/** Resolves a card the caller may open (its class must be one they teach). */
function openOwn(user: SeedUser, reportCardId: string) {
  const hit = resolveCard(reportCardId);
  if (!hit) {
    return { error: problem(404, 'NOT_FOUND', 'Unknown report card') };
  }
  const access = accessOf(user, hit.classId);
  if ('error' in access) {
    return { error: access.error };
  }
  return { hit, access, row: cardRow(hit.classId, hit.studentId) };
}

const isLocked = (status: ReportCardStatus) => status === 'submitted' || status === 'approved';

/** Which comments the caller owes before the card counts as commented / can be submitted. */
function missingFields(row: SeedTeacherCard, access: Access): string[] {
  const missing: string[] = [];
  if (access.subjectCodes.some(code => !(row.subjectComments[code] ?? '').trim())) {
    missing.push('subjectComment');
  }
  if (access.isHomeroom) {
    if (!row.homeroomComment.trim()) {
      missing.push('homeroomComment');
    }
    if (!row.conduct) {
      missing.push('conduct');
    }
    if (!row.effort) {
      missing.push('effort');
    }
  }
  return missing;
}

// ---- #50 / #51 teacher variants -------------------------------------------------------------------

export function teacherCardDetail(user: SeedUser, reportCardId: string, locale: Locale): MockResult<ReportCard> {
  const found = openOwn(user, reportCardId);
  if (found.error) {
    return found.error;
  }
  const { hit, access, row } = found;
  const me = ranked(hit.classId).find(r => r.studentId === hit.studentId);
  const average = me?.avg ?? seedAverage(hit.classId, hit.studentId, hit.fullName);
  const cls = find.class(hit.classId);
  const term = db.terms.find(t => t.termId === db.school.activeTermId);
  const year = db.school.academicYear.replace('-', '–');
  const subjects = classSubjects(hit.classId);
  const academic = subjects.filter(s => s.code !== 'PE');
  const absences = (me?.rank ?? 1) % 3;
  const days = {
    en: `${SCHOOL_DAYS - absences} of ${SCHOOL_DAYS} days`,
    fr: `${SCHOOL_DAYS - absences} jours sur ${SCHOOL_DAYS}`,
    ar: `${SCHOOL_DAYS - absences} من ${SCHOOL_DAYS} يومًا`,
  }[locale];
  const homeroomName = find.user(cls?.homeroomTeacherId ?? '')?.displayName ?? '';
  const body: ReportCard = {
    id: reportCardId,
    school: { name: db.school.name, nameAr: db.school.nameAr },
    student: { fullName: hit.fullName, studentNo: hit.studentId },
    term: `${REPORT_TERM_LABEL[locale][(term?.number ?? 1) - 1]} ${year}`,
    year,
    class: cls?.name ?? '',
    version: 1,
    subjects: subjects.map(s => {
      const idx = academic.findIndex(a => a.code === s.code);
      return {
        name: s.name,
        subjectId: subjectIdFor(s.code),
        counted: s.code !== 'PE',
        teacher: s.teacher,
        mark: s.code === 'PE' ? seedMark(average, 7) : seedMark(average, Math.max(idx, 0)),
        classAverage: SUBJECT_CLASS_AVG[s.code] ?? round1(average),
        comment: row.subjectComments[s.code] ?? '',
      };
    }),
    generalAverage: round1(average),
    rank: me?.rank ?? null,
    classSize: me?.classSize ?? null,
    mention: mentionFor(average),
    attendance: days,
    conduct: mentionWire(row.conduct),
    effort: mentionWire(row.effort),
    homeroom: { name: homeroomName, comment: row.homeroomComment },
    coordinator: COORDINATOR_NAME,
    coordinatorApproved: row.status === 'approved',
    acknowledged: null,
    status: row.status,
    isHomeroom: access.isHomeroom,
    subjectComment: row.subjectComments[access.subjectCode] ?? '',
    homeroomComment: row.homeroomComment,
    editableSubjectIds: isLocked(row.status) ? [] : access.subjectCodes.map(subjectIdFor),
  };
  return { body };
}

export function teacherCardPdf(user: SeedUser, reportCardId: string): MockResult<ReportCardPdf> {
  const found = openOwn(user, reportCardId);
  if (found.error) {
    return found.error;
  }
  const { hit, row } = found;
  const cls = find.class(hit.classId);
  const draft = row.status !== 'approved';
  const expiresAt = new Date(mockClock.now().getTime() + PDF_LINK_TTL_MS).toISOString();
  return {
    body: {
      url: `https://files.alarz.edu.lb/report-cards/${reportCardId}_${draft ? 'draft' : 'v1'}_rank.pdf?sig=mock&exp=600`,
      expiresAt,
      name: `${draft ? 'DRAFT ' : ''}${hit.fullName} ${cls?.name ?? ''} T1.pdf`,
      contentType: 'application/pdf',
      sizeBytes: 176000,
    },
  };
}

// ---- #53 #54 #55 ----------------------------------------------------------------------------------

export function registerTeacherReportCardsHandlers(): void {
  registerMockHandler(endpoints.reportCards.forClass, req =>
    withCaller<ClassReportCards>(req, user => {
      const classId = String(req.path.classId ?? '');
      const access = accessOf(user, classId);
      if ('error' in access) {
        return access.error;
      }
      const locale = localeOf(req.headers);
      const termId = String(req.query.termId ?? db.school.activeTermId);
      const term = db.terms.find(t => t.termId === db.school.activeTermId);
      const active = termId === db.school.activeTermId;
      const students: ClassReportCardRow[] = active
        ? ranked(classId).map(r => {
            const row = cardRow(classId, r.studentId);
            return {
              reportCardId: teacherCardId(classId, r.studentId),
              studentId: r.studentId,
              fullName: r.fullName,
              generalAvg: round1(r.avg),
              rank: r.rank,
              classSize: r.classSize,
              mention: mentionFor(r.avg),
              status: row.status,
            };
          })
        : [];
      const count = (s: ReportCardStatus) => students.filter(r => r.status === s).length;
      const year = db.school.academicYear.replace('-', '–');
      return {
        body: {
          isHomeroom: access.isHomeroom,
          commentsDueAt: COMMENTS_DUE_AT,
          releaseAt: term?.reportCardReleaseAt ?? '',
          term: `${REPORT_TERM_LABEL[locale][(term?.number ?? 1) - 1]} ${year}`,
          className: find.class(classId)?.name ?? '',
          summary: {
            draft: count('draft'),
            commented: count('commented'),
            submitted: count('submitted'),
            approved: count('approved'),
            total: students.length,
          },
          students: listOrEmpty(req, students),
        },
      };
    }),
  );

  registerMockHandler(
    endpoints.reportCards.updateComments,
    req =>
      withCaller<UpdateCommentsResponse>(req, user => {
        const found = openOwn(user, String(req.path.reportCardId ?? ''));
        if (found.error) {
          return found.error;
        }
        const { access, row } = found;
        const body = req.body;
        if (!body || typeof body !== 'object') {
          return problem(400, 'INVALID_FIELDS', 'A body is required');
        }
        if (body.subjectComment !== undefined && !body.subjectId) {
          return problem(400, 'INVALID_FIELDS', 'subjectId is required with subjectComment', { subjectId: ['required'] });
        }
        const code = body.subjectId ? access.subjectCodes.find(c => subjectIdFor(c) === body.subjectId) : undefined;
        if (body.subjectId && !code) {
          return problem(403, 'CLASS_NOT_ASSIGNED', 'That is not your subject in this class');
        }
        const homeroomFields = body.homeroomComment !== undefined || body.conduct !== undefined || body.effort !== undefined;
        if (homeroomFields && !access.isHomeroom) {
          return problem(403, 'NOT_HOMEROOM', 'Only the homeroom teacher writes these fields');
        }
        if (isLocked(row.status)) {
          return problem(409, 'ALREADY_SUBMITTED', 'This report card is already submitted');
        }
        const errors: Record<string, string[]> = {};
        for (const key of ['subjectComment', 'homeroomComment'] as const) {
          const v = body[key];
          if (v !== undefined && (typeof v !== 'string' || v.length > REPORT_COMMENT_MAX)) {
            errors[key] = ['too_long'];
          }
        }
        for (const key of ['conduct', 'effort'] as const) {
          const v = body[key];
          if (v !== undefined && (typeof v !== 'string' || v.length > 100 || !parseMention(v))) {
            errors[key] = ['invalid'];
          }
        }
        if (Object.keys(errors).length) {
          return problem(400, 'INVALID_FIELDS', 'Check the comments', errors);
        }
        if (body.subjectComment !== undefined && code) {
          row.subjectComments[code] = body.subjectComment.trim();
        }
        if (body.homeroomComment !== undefined) {
          row.homeroomComment = body.homeroomComment.trim();
        }
        if (body.conduct !== undefined) {
          row.conduct = parseMention(body.conduct);
        }
        if (body.effort !== undefined) {
          row.effort = parseMention(body.effort);
        }
        const written = access.subjectCodes.every(c => (row.subjectComments[c] ?? '').trim()) && (!access.isHomeroom || row.homeroomComment.trim());
        row.status = written ? 'commented' : 'draft';
        return { body: { id: String(req.path.reportCardId), status: row.status, updatedAt: mockClock.now().toISOString() } };
      }),
    { onErrorScenario: () => problem(409, 'ALREADY_SUBMITTED', 'This report card is already submitted') },
  );

  registerMockHandler(
    endpoints.reportCards.submit,
    req =>
      withCaller<SubmitReportCardResponse>(req, user => {
        const found = openOwn(user, String(req.path.reportCardId ?? ''));
        if (found.error) {
          return found.error;
        }
        const { access, row, hit } = found;
        if (isLocked(row.status)) {
          return problem(409, 'ALREADY_SUBMITTED', 'This report card is already submitted');
        }
        const missing = missingFields(row, access);
        if (missing.length) {
          return problem(422, 'REPORT_CARD_INCOMPLETE', 'Write every comment before submitting', Object.fromEntries(missing.map(k => [k, ['required']])));
        }
        if ((db.classStats[hit.classId]?.publishedAssessments ?? 0) === 0) {
          return problem(422, 'MARKS_NOT_PUBLISHED', 'Publish at least one assessment first');
        }
        row.status = 'submitted';
        return { body: { status: 'submitted', submittedAt: mockClock.now().toISOString(), coordinatorNotified: true } };
      }),
    { onErrorScenario: () => problem(409, 'ALREADY_SUBMITTED', 'This report card is already submitted') },
  );
}
