// §6h Homework handlers, teacher side (spec-homework.md #31 T, #32, #33, #35–#38; spec-screens #58–#61; C33, ADR-041).
// Teachers of the class + subject only (403 CLASS_NOT_ASSIGNED). The roster rows (C29) are the students; their
// hand-ins live in `db.homeworkState` next to the student side, so a review or a redo shows up in #30/#31 at once.
// - submittedCount = handed in (marked ones included); lateCount = handed in after the due time.
// - review: only a handed-in work (409 NOTHING_HANDED_IN), mark 0..max (422 SCORE_OUT_OF_RANGE), feedback ≤ 500.
// - redo (404 when the hand-in is not active): archives the hand-in into the history (kept), the status goes back to todo/missing with `redo.reason`.
// - remind: pending = no active hand-in; omit studentIds = everyone pending; 409 NONE_PENDING; 202.
// Error codes are ours (ADR-041): CLASS_NOT_ASSIGNED, NOTHING_HANDED_IN, NONE_PENDING, SCORE_OUT_OF_RANGE.
import { endpoints } from '../../api/endpoints';
import { problem, registerMockHandler, type MockResult } from '../../api/transport/mockRegistry';
import {
  HOMEWORK_FEEDBACK_MAX,
  HOMEWORK_MAX_MARK_CAP,
  HOMEWORK_TITLE_MAX,
  type ClassHomeworkItem,
  type ClassHomeworkList,
  type CreateHomeworkResponse,
  type HomeworkStudentRow,
  type RemindResponse,
  type ReviewSubmissionResponse,
  type StudentSubmission,
  type TeacherHomeworkDetail,
} from '../../api/types/homework';
import { withCaller } from '../auth';
import { mockClock } from '../clock';
import { db, find, nextId } from '../db';
import { isEmpty } from '../scenarios';
import type { SeedHomework, SeedHomeworkState } from '../seed/homework';
import type { SeedUser } from '../seed/types';
import { beirutDate } from './home';
import { statusOf } from './homework';
import { subjectIdFor } from './teacherClasses';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function ownHomework(user: SeedUser, homeworkId: string): { hw: SeedHomework } | { error: MockResult<never> } {
  if (!user.roles.includes('teacher')) {
    return { error: problem(403, 'FORBIDDEN', 'Teachers only') };
  }
  const hw = db.homework.find(h => h.homeworkId === homeworkId);
  if (!hw) {
    return { error: problem(404, 'NOT_FOUND', 'Homework not found') };
  }
  const mine = db.teachingAssignments.some(
    a => a.teacherId === user.id && a.classId === hw.classId && a.subjectCode === hw.subjectCode,
  );
  return mine ? { hw } : { error: problem(403, 'CLASS_NOT_ASSIGNED', 'You do not teach this class') };
}

/** Every subject the teacher gives to the class (C43: there can be two), or a problem. */
function ownClass(user: SeedUser, classId: string): { subjectCodes: string[] } | { error: MockResult<never> } {
  if (!user.roles.includes('teacher')) {
    return { error: problem(403, 'FORBIDDEN', 'Teachers only') };
  }
  if (!find.class(classId)) {
    return { error: problem(404, 'NOT_FOUND', 'Unknown class') };
  }
  const mine = db.teachingAssignments.filter(x => x.teacherId === user.id && x.classId === classId);
  return mine.length
    ? { subjectCodes: mine.map(a => a.subjectCode) }
    : { error: problem(403, 'CLASS_NOT_ASSIGNED', 'You do not teach this class') };
}

const handedIn = (s: SeedHomeworkState | undefined) => s?.status === 'submitted' || s?.status === 'marked';

function summaryOf(hw: SeedHomework): ClassHomeworkItem {
  const roster = db.rosters[hw.classId] ?? [];
  const states = db.homeworkState[hw.homeworkId] ?? {};
  return {
    id: hw.homeworkId,
    subjectId: subjectIdFor(hw.subjectCode),
    title: hw.title,
    dueDate: hw.due,
    maxMark: hw.maxScore,
    submittedCount: roster.filter(r => handedIn(states[r.studentId])).length,
    markedCount: roster.filter(r => states[r.studentId]?.status === 'marked').length,
    totalStudents: roster.length,
  };
}

function rowsOf(hw: SeedHomework): HomeworkStudentRow[] {
  const now = mockClock.now();
  const states = db.homeworkState[hw.homeworkId] ?? {};
  return (db.rosters[hw.classId] ?? []).map(r => {
    const state = states[r.studentId];
    const status = statusOf(hw, state, now);
    const done = status === 'submitted' || status === 'marked';
    return {
      studentId: r.studentId,
      fullName: r.fullName,
      submissionId: done ? state?.submissionId ?? null : null,
      status,
      late: done && !!state?.late,
      mark: status === 'marked' ? state?.score ?? null : null,
    };
  });
}

/** The hand-in a submission id belongs to (any homework of a class the caller teaches). */
function findSubmission(user: SeedUser, submissionId: string) {
  for (const hw of db.homework) {
    const byStudent = db.homeworkState[hw.homeworkId] ?? {};
    for (const [studentId, state] of Object.entries(byStudent)) {
      if (state.submissionId === submissionId && handedIn(state)) {
        const own = ownHomework(user, hw.homeworkId);
        return 'error' in own ? own : { hw, studentId, state };
      }
    }
  }
  return { error: problem(404, 'NOT_FOUND', 'Submission not found') };
}

export function registerTeacherHomeworkHandlers(): void {
  registerMockHandler(endpoints.homework.forClass, req =>
    withCaller<ClassHomeworkList>(req, user => {
      const classId = String(req.path.classId);
      const own = ownClass(user, classId);
      if ('error' in own) {
        return own.error;
      }
      if (isEmpty(req)) {
        return { body: { items: [] } };
      }
      const items = db.homework
        .filter(h => h.classId === classId && own.subjectCodes.includes(h.subjectCode))
        .sort((a, b) => b.due.localeCompare(a.due))
        .map(summaryOf);
      return { body: { items } };
    }),
  );

  registerMockHandler(endpoints.homework.create, req =>
    withCaller<CreateHomeworkResponse>(req, user => {
      const body = req.body ?? {};
      // `cc-<classId>-<subjectCode>` (courseIdFor): the class and the subject in one id.
      const course = /^cc-(.+)-([^-]+)$/.exec(String(body.classCourseId ?? ''));
      if (!course) {
        return problem(422, 'INVALID_FIELDS', 'Check the form', { classCourseId: ['Pick the class and subject'] });
      }
      const classId = course[1];
      const own = ownClass(user, classId);
      if ('error' in own) {
        return own.error;
      }
      const title = String(body.title ?? '').trim();
      const instructions = String(body.instructions ?? '').trim();
      const dueDate = String(body.dueDate ?? '');
      const maxMark = Number(body.maxMark);
      const errors: Record<string, string[]> = {};
      const subjectCode = own.subjectCodes.find(c => c === course[2]);
      if (!subjectCode) {
        return problem(403, 'CLASS_NOT_ASSIGNED', 'You do not teach this subject in this class');
      }
      if (!title || title.length > HOMEWORK_TITLE_MAX) {
        errors.title = ['Title is required (max 120 characters)'];
      }
      if (!DATE_RE.test(dueDate) || Number.isNaN(Date.parse(dueDate))) {
        errors.dueDate = ['Pick a due date'];
      }
      if (!Number.isFinite(maxMark) || maxMark <= 0 || maxMark > HOMEWORK_MAX_MARK_CAP) {
        errors.maxMark = ['The mark must be between 1 and 100'];
      }
      const fileIds: string[] = Array.isArray(body.attachmentFileIds) ? body.attachmentFileIds.map(String) : [];
      const files = fileIds.map(id => db.files.find(f => f.fileId === id && f.ownerId === user.id && f.purpose === 'homework'));
      if (new Set(fileIds).size !== fileIds.length || files.some(f => !f)) {
        errors.attachmentFileIds = ['Upload each file with the purpose homework first'];
      }
      if (Object.keys(errors).length || !subjectCode) {
        return problem(422, 'INVALID_FIELDS', 'Check the form', errors);
      }
      const hw: SeedHomework = {
        homeworkId: nextId('hw'),
        classId,
        subjectCode,
        title,
        givenOn: beirutDate(),
        due: dueDate,
        // 07:40 Beirut, the start of the first period (same rule as the seed).
        dueAt: `${dueDate}T05:40:00Z`,
        instructions,
        maxScore: maxMark,
        attachments: files.map(f => ({ fileId: f!.fileId, name: f!.name, contentType: f!.contentType })),
      };
      db.homework.push(hw);
      return {
        status: 201,
        body: {
          homeworkId: hw.homeworkId,
          classId,
          subjectId: subjectIdFor(subjectCode),
          subject: find.subject(subjectCode)?.name ?? subjectCode,
          teacher: user.displayName,
          teacherUserId: user.id,
          title,
          instructions,
          dueDate,
          dueAt: hw.dueAt,
          maxMark,
          attachments: files.map(f => ({ fileId: f!.fileId, name: f!.name, contentType: f!.contentType, sizeBytes: f!.sizeBytes })),
          status: 'todo',
        },
      };
    }),
  );

  // C43: delete works only while nobody has handed in (409 HOMEWORK_HAS_SUBMISSIONS). There is no edit endpoint.
  registerMockHandler(endpoints.homework.delete, req =>
    withCaller<undefined>(req, user => {
      const own = ownHomework(user, String(req.path.homeworkId));
      if ('error' in own) {
        return own.error;
      }
      const { hw } = own;
      const states = db.homeworkState[hw.homeworkId] ?? {};
      if (Object.values(states).some(s => handedIn(s) || (s.archived?.length ?? 0) > 0)) {
        return problem(409, 'HOMEWORK_HAS_SUBMISSIONS', 'This homework already has hand-ins');
      }
      db.homework = db.homework.filter(h => h.homeworkId !== hw.homeworkId);
      delete db.homeworkState[hw.homeworkId];
      return { status: 204, body: undefined };
    }),
  );

  registerMockHandler(endpoints.homework.teacherDetail, req =>
    withCaller<TeacherHomeworkDetail>(req, user => {
      const own = ownHomework(user, String(req.path.homeworkId));
      if ('error' in own) {
        return own.error;
      }
      const { hw } = own;
      const students = rowsOf(hw);
      const done = students.filter(s => s.status === 'submitted' || s.status === 'marked');
      return {
        body: {
          homeworkId: hw.homeworkId,
          classId: hw.classId,
          subjectId: subjectIdFor(hw.subjectCode),
          subject: find.subject(hw.subjectCode)?.name ?? hw.subjectCode,
          attachments: (hw.attachments ?? []).map(f => ({ ...f, sizeBytes: 180 * 1024 })),
          title: hw.title,
          instructions: hw.instructions,
          dueDate: hw.due,
          dueAt: hw.dueAt,
          maxMark: hw.maxScore,
          totalStudents: students.length,
          submittedCount: done.length,
          lateCount: done.filter(s => s.late).length,
          notSubmittedCount: students.length - done.length,
          markedCount: students.filter(s => s.status === 'marked').length,
          students: isEmpty(req) ? [] : students,
        },
      };
    }),
  );

  registerMockHandler(endpoints.homework.studentSubmission, req =>
    withCaller<StudentSubmission>(req, user => {
      const own = ownHomework(user, String(req.path.homeworkId));
      if ('error' in own) {
        return own.error;
      }
      const { hw } = own;
      const studentId = String(req.path.studentId);
      const row = (db.rosters[hw.classId] ?? []).find(r => r.studentId === studentId);
      if (!row) {
        return problem(404, 'NOT_FOUND', 'This student is not in the class');
      }
      const state = db.homeworkState[hw.homeworkId]?.[studentId];
      const status = statusOf(hw, state, mockClock.now());
      const done = status === 'submitted' || status === 'marked';
      return {
        body: {
          submissionId: done ? state?.submissionId ?? null : null,
          status,
          late: done && !!state?.late,
          maxMark: hw.maxScore,
          mark: status === 'marked' ? state?.score ?? null : null,
          feedback: status === 'marked' ? state?.feedback ?? null : null,
          files: done ? state?.files ?? [] : [],
          history: (state?.archived ?? []).map(h => ({
            submissionId: h.submissionId,
            submittedAt: h.submittedAt,
            archivedAt: h.archivedAt,
            redoReason: h.reason,
            files: h.files,
          })),
          redo: state?.redo ?? null,
        },
      };
    }),
  );

  registerMockHandler(endpoints.homework.review, req =>
    withCaller<ReviewSubmissionResponse>(req, user => {
      const found = findSubmission(user, String(req.path.submissionId));
      if ('error' in found) {
        return found.error;
      }
      const { hw, state } = found;
      const mark = Number(req.body?.mark);
      const feedback = String(req.body?.feedback ?? '').trim();
      if (req.body?.mark === null || req.body?.mark === undefined || !Number.isFinite(mark) || mark < 0 || mark > hw.maxScore) {
        return problem(422, 'SCORE_OUT_OF_RANGE', 'The mark must be between 0 and the maximum', {
          mark: [`Enter a mark from 0 to ${hw.maxScore}`],
        });
      }
      if (feedback.length > HOMEWORK_FEEDBACK_MAX) {
        return problem(422, 'INVALID_FIELDS', 'Feedback is too long', { feedback: ['Max 500 characters'] });
      }
      state.status = 'marked';
      state.score = Math.round(mark * 100) / 100;
      state.feedback = feedback || undefined;
      state.feedbackByUserId = user.id;
      return { body: { status: 'marked', returnedAt: mockClock.now().toISOString() } };
    }),
  );

  registerMockHandler(endpoints.homework.requestRedo, req =>
    withCaller<undefined>(req, user => {
      const found = findSubmission(user, String(req.path.submissionId));
      if ('error' in found) {
        return found.error;
      }
      const { state } = found;
      const reason = String(req.body?.reason ?? '').trim();
      if (!reason || reason.length > HOMEWORK_FEEDBACK_MAX) {
        return problem(422, 'INVALID_FIELDS', 'Say what to redo', { reason: ['A reason is required (max 500 characters)'] });
      }
      const at = mockClock.now().toISOString();
      (state.archived ??= []).push({
        submissionId: state.submissionId ?? '',
        submittedAt: state.submittedAt ?? at,
        archivedAt: at,
        reason,
        files: state.files ?? [],
      });
      // Back to "not handed in": the CASE rule then gives todo or missing, and the student sees `redo.reason`.
      state.status = 'todo';
      state.redo = { reason, at };
      delete state.submissionId;
      delete state.submittedAt;
      delete state.files;
      delete state.late;
      delete state.score;
      delete state.feedback;
      delete state.feedbackByUserId;
      return { body: undefined };
    }),
  );

  registerMockHandler(endpoints.homework.remind, req =>
    withCaller<RemindResponse>(req, user => {
      const own = ownHomework(user, String(req.path.homeworkId));
      if ('error' in own) {
        return own.error;
      }
      const { hw } = own;
      const asked = Array.isArray(req.body?.studentIds) ? req.body.studentIds.map(String) : undefined;
      const now = mockClock.now();
      const byStudent = (db.homeworkState[hw.homeworkId] ??= {});
      const pending = (db.rosters[hw.classId] ?? []).filter(r => {
        const s = statusOf(hw, byStudent[r.studentId], now);
        return (s === 'todo' || s === 'missing') && (!asked || asked.includes(r.studentId));
      });
      if (pending.length === 0) {
        return problem(409, 'NONE_PENDING', 'Nobody is waiting to hand in');
      }
      const at = now.toISOString();
      for (const r of pending) {
        const s = (byStudent[r.studentId] ??= { status: 'todo' });
        s.reminderSentAt = at;
      }
      return { status: 202, body: { studentCount: pending.length } };
    }),
  );
}
