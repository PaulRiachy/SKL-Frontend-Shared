// §6h Homework handlers, student/parent side (spec-homework.md #30 #31 #34, spec-screens #12 #13).
// - forStudent: the whole term; status by the server's CASE rule (no hand-in + past due → missing, else todo).
// - detail (S/P): one homework with instructions, the active hand-in, mark, feedback and redo (ADR-022 shape).
// - handIn: one active hand-in per student (409 ALREADY_SUBMITTED), late = now > dueAt and still accepted.
//   The Idempotency-Key replays the first answer (spec §1.2), so a retried tap never doubles.
// Teacher endpoints (#31 T, #32 #33 #35–#38) land in C33.
import { endpoints } from '../../api/endpoints';
import { problem, registerMockHandler } from '../../api/transport/mockRegistry';
import type {
  HandInResponse,
  HomeworkCounts,
  HomeworkDetail,
  HomeworkStatus,
  StudentHomeworkItem,
  StudentHomeworkList,
} from '../../api/types/homework';
import { withCaller } from '../auth';
import { mockClock } from '../clock';
import { db, find, nextId } from '../db';
import { isEmpty } from '../scenarios';
import type { SeedHomework, SeedHomeworkState } from '../seed/homework';
import { accessStudent } from './access';
import { shortTeacherName } from './timetable';

function teacherIdOf(hw: SeedHomework): string | undefined {
  return db.teachingAssignments.find(a => a.classId === hw.classId && a.subjectCode === hw.subjectCode)?.teacherId;
}

function teacherName(userId: string | undefined): string {
  const u = userId ? find.user(userId) : undefined;
  return u ? shortTeacherName(u.displayName) : '';
}

/** The server's SQL CASE. */
export function statusOf(hw: SeedHomework, state: SeedHomeworkState | undefined, now: Date): HomeworkStatus {
  if (state?.status === 'submitted' || state?.status === 'marked') {
    return state.status;
  }
  return now.getTime() > Date.parse(hw.dueAt) ? 'missing' : 'todo';
}

export function itemOf(hw: SeedHomework, studentId: string, now: Date): StudentHomeworkItem {
  const state = db.homeworkState[hw.homeworkId]?.[studentId];
  const status = statusOf(hw, state, now);
  const teacherUserId = teacherIdOf(hw) ?? '';
  const handedIn = status === 'submitted' || status === 'marked';
  const marked = status === 'marked' && state?.score !== undefined;
  return {
    homeworkId: hw.homeworkId,
    title: hw.title,
    subject: find.subject(hw.subjectCode)?.name ?? hw.subjectCode,
    teacher: teacherName(teacherUserId),
    teacherUserId,
    dueAt: hw.dueAt,
    status,
    submittedAt: handedIn && state?.submittedAt ? state.submittedAt : null,
    late: handedIn && state?.submittedAt ? !!state.late : null,
    score: marked ? state.score ?? null : null,
    maxScore: marked ? hw.maxScore : null,
    feedback: marked && state.feedback ? state.feedback : null,
    feedbackBy: marked && state.feedback ? teacherName(state.feedbackByUserId ?? teacherUserId) : null,
    reminderSentAt: state?.reminderSentAt && !handedIn ? state.reminderSentAt : null,
    redo: state?.redo && !handedIn ? state.redo : null,
  };
}

/** The student's term items (shared with Home and the badges so they follow hand-ins). */
export function homeworkItemsOf(studentId: string): StudentHomeworkItem[] {
  const student = find.student(studentId);
  const term = db.terms.find(t => t.termId === db.school.activeTermId);
  if (!student || !term) {
    return [];
  }
  const now = mockClock.now();
  return db.homework.filter(h => h.classId === student.classId && h.givenOn >= term.startDate && h.givenOn <= term.endDate)
    .map(h => itemOf(h, studentId, now))
    .sort((a, b) => a.dueAt.localeCompare(b.dueAt));
}

/** A key's first answer, scoped to the caller and the request (spec §1.2). */
function idempotencyScope(userId: string, homeworkId: string, key: string): string {
  return `${userId}|POST|/homework/${homeworkId}/submissions|${key}`;
}

export function registerHomeworkHandlers(): void {
  registerMockHandler(endpoints.homework.forStudent, req =>
    withCaller<StudentHomeworkList>(req, user => {
      const access = accessStudent(user, String(req.path.studentId));
      if (!access.ok) {
        return access.error;
      }
      const termId = req.query.termId ? String(req.query.termId) : db.school.activeTermId;
      const term = db.terms.find(t => t.termId === termId);
      if (!term) {
        return problem(404, 'NOT_FOUND', 'Unknown term');
      }
      const now = mockClock.now();
      const items = isEmpty(req)
        ? []
        : db.homework.filter(h => h.classId === access.student.classId && h.givenOn >= term.startDate && h.givenOn <= term.endDate)
            .map(h => itemOf(h, access.student.id, now))
            .sort((a, b) => a.dueAt.localeCompare(b.dueAt));
      // Teachers get the class summary shape of #31/#32 in C33.
      const counts: HomeworkCounts = { todo: 0, missing: 0, submitted: 0, marked: 0 };
      for (const i of items) {
        counts[i.status] += 1;
      }
      return { body: { counts, items } };
    }),
  );

  registerMockHandler(endpoints.homework.detail, req =>
    withCaller<HomeworkDetail>(req, user => {
      const hw = db.homework.find(h => h.homeworkId === String(req.path.homeworkId));
      if (!hw) {
        return problem(404, 'NOT_FOUND', 'Homework not found');
      }
      // Students may omit studentId (themself); parents must pass the child. The teacher summary shape: C33.
      const studentId = req.query.studentId ? String(req.query.studentId) : user.studentId;
      if (!studentId) {
        return problem(400, 'INVALID_FIELDS', 'studentId is required');
      }
      const access = accessStudent(user, studentId);
      if (!access.ok) {
        return access.error;
      }
      if (access.student.classId !== hw.classId) {
        return problem(403, 'FORBIDDEN', 'This homework is not for this student');
      }
      const item = itemOf(hw, studentId, mockClock.now());
      const state = db.homeworkState[hw.homeworkId]?.[studentId];
      const handedIn = item.status === 'submitted' || item.status === 'marked';
      const archived = state?.archived ?? [];
      // Empty keys are left out, like the backend (ADR-047).
      return {
        body: {
          homeworkId: hw.homeworkId,
          title: hw.title,
          subject: item.subject,
          teacher: item.teacher,
          teacherUserId: item.teacherUserId,
          dueDate: hw.due,
          dueAt: hw.dueAt,
          status: item.status,
          instructions: hw.instructions,
          maxMark: hw.maxScore,
          attachments: (hw.attachments ?? []).map(f => ({ ...f, sizeBytes: 180 * 1024 })),
          ...(handedIn && state?.submissionId && state.submittedAt
            ? {
                submission: {
                  submissionId: state.submissionId,
                  submittedAt: state.submittedAt,
                  late: !!state.late,
                  ...(item.score != null ? { score: item.score } : {}),
                  ...(item.feedback ? { feedback: item.feedback } : {}),
                  files: state.files ?? [],
                },
              }
            : {}),
          ...(archived.length > 0
            ? {
                history: archived.map(h => ({
                  submissionId: h.submissionId,
                  submittedAt: h.submittedAt,
                  archivedAt: h.archivedAt,
                  redoReason: h.reason,
                  files: h.files,
                })),
              }
            : {}),
          ...(item.redo ? { redo: item.redo } : {}),
        },
      };
    }),
  );

  registerMockHandler(
    endpoints.homework.handIn,
    req =>
      withCaller<HandInResponse>(req, user => {
        if (!user.roles.includes('student') || !user.studentId) {
          return problem(403, 'FORBIDDEN', 'Only students hand in homework');
        }
        const key = req.headers['idempotency-key'];
        const scope = key ? idempotencyScope(user.id, String(req.path.homeworkId), key) : undefined;
        const replay = scope ? db.idempotency[scope] : undefined;
        if (replay) {
          return { status: replay.status, body: replay.body as HandInResponse };
        }
        const studentId = user.studentId;
        const student = find.student(studentId);
        const hw = db.homework.find(h => h.homeworkId === String(req.path.homeworkId));
        if (!hw || !student) {
          return problem(404, 'NOT_FOUND', 'Homework not found');
        }
        if (student.classId !== hw.classId) {
          return problem(403, 'FORBIDDEN', 'This homework is not for you');
        }
        const fileIds = Array.isArray(req.body?.fileIds) ? req.body.fileIds.map(String) : [];
        if (fileIds.length === 0) {
          return problem(400, 'INVALID_FIELDS', 'Attach at least one file');
        }
        const rows = fileIds.map(id => db.files.find(f => f.fileId === id));
        // Only the caller's own, still unused submission uploads (a file is unused until a record references it).
        if (rows.some(r => !r || r.ownerId !== user.id || r.purpose !== 'submission' || r.studentIds)) {
          return problem(400, 'INVALID_FIELDS', 'One of the files is not yours');
        }
        const byStudent = (db.homeworkState[hw.homeworkId] ??= {});
        const current = byStudent[studentId];
        if (current?.status === 'submitted' || current?.status === 'marked') {
          return problem(409, 'ALREADY_SUBMITTED', 'This homework has already been handed in');
        }
        const now = mockClock.now();
        const late = now.getTime() > Date.parse(hw.dueAt);
        const submissionId = nextId('sub');
        const submittedAt = now.toISOString();
        byStudent[studentId] = {
          status: 'submitted',
          late,
          submissionId,
          submittedAt,
          files: rows.map(r => ({ fileId: r!.fileId, name: r!.name, contentType: r!.contentType })),
        };
        // The file is now referenced by a record: the student's guardians may open it too.
        for (const r of rows) {
          r!.studentIds = [studentId];
        }
        const body: HandInResponse = { submissionId, status: 'submitted', late, submittedAt };
        if (scope) {
          db.idempotency[scope] = { status: 201, body };
        }
        return { status: 201, body };
      }),
    { onErrorScenario: () => problem(409, 'ALREADY_SUBMITTED', 'This homework has already been handed in') },
  );
}
