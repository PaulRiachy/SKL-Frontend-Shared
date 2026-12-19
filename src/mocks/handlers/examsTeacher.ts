// §6k Teacher exams (spec-exams.md #58, #62–#67; screens #73, #75–#78; C37, ADR-045).
// - list/detail: the caller's own exams, newest first (drafts without a date last). 404 for another teacher's exam.
// - create: classId must be one the caller teaches (403 CLASS_NOT_ASSIGNED); title ≤ 120; 1–200 questions.
//   Always a draft. Grading mode follows the type (mcq → auto, essay → manual, mixed → auto + manual).
// - publish: 409 EXAM_CONFLICT when not a draft; 422 EXAM_INCOMPLETE without both the paper and the answer key (essay too, C44).
// - update (C44): draft only (409 EXAM_CONFLICT), term fixed (400 EXAM_INVALID), same field checks as create; fileIds replace both files.
// - autoGrade: MCQ only (422 NOT_MCQ), published only (409 NOT_PUBLISHED). Marks come from stored answers,
//   which do not exist yet (open item O-1): the mock just flips the status.
// - submissions: always empty (O-1).
// - uploadPaper (#58): author of the exam item (403 CLASS_NOT_ASSIGNED); allowed while pending or rejected (a re-upload clears the reason), else 409 ALREADY_SUBMITTED; 422 unknown or identical files.
import { endpoints } from '../../api/endpoints';
import { problem, registerMockHandler, type MockResult } from '../../api/transport/mockRegistry';
import { EXAM_QUESTIONS_MAX, EXAM_TITLE_MAX, type CreateExamRequest, type GradingMode, type TeacherExamDetail, type TeacherExamSummary, type TeacherExamType } from '../../api/types/exams';
import { withCaller } from '../auth';
import { db, find, nextId } from '../db';
import { listOrEmpty } from '../scenarios';
import type { SeedTeacherExam } from '../seed/examsTeacher';
import type { SeedUser } from '../seed/types';

const TYPES: readonly TeacherExamType[] = ['mcq', 'essay', 'mixed'];
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MODE: Record<TeacherExamType, GradingMode> = { mcq: 'auto', essay: 'manual', mixed: 'autoAndManual' };

const isTeacher = (user: SeedUser) => user.roles.includes('teacher');

const summary = (e: SeedTeacherExam): TeacherExamSummary => ({
  id: e.id,
  className: find.class(e.classId)?.name ?? e.classId,
  title: e.title,
  type: e.type,
  questionCount: e.questionCount,
  status: e.status,
  date: e.date,
});

function ownExam(user: SeedUser, id: string): { exam: SeedTeacherExam } | { error: MockResult<never> } {
  if (!isTeacher(user)) {
    return { error: problem(403, 'FORBIDDEN', 'Teachers only') };
  }
  const exam = db.teacherExams.find(e => e.id === id && e.teacherId === user.id);
  return exam ? { exam } : { error: problem(404, 'NOT_FOUND', 'Exam not found') };
}

export function registerTeacherExamsHandlers(): void {
  registerMockHandler(endpoints.exams.list, req =>
    withCaller(req, user => {
      if (!isTeacher(user)) {
        return problem(403, 'FORBIDDEN', 'Teachers only');
      }
      const termId = req.query.termId ? String(req.query.termId) : db.school.activeTermId;
      const items = db.teacherExams
        .filter(e => e.teacherId === user.id && e.termId === termId)
        .sort((a, b) => (b.date ?? '9999').localeCompare(a.date ?? '9999'))
        .map(summary);
      return { body: { items: listOrEmpty(req, items) } };
    }),
  );

  // Shared by create and the draft edit. Returns the problem, or the checked pieces.
  function checkExam(user: SeedUser, b: CreateExamRequest): { error: MockResult<never> } | { title: string; files: { fileId: string; name: string }[] } {
    const errors: Record<string, string[]> = {};
    const title = typeof b.title === 'string' ? b.title.trim() : '';
    if (!title || title.length > EXAM_TITLE_MAX) {
      errors.title = [`Title is required (max ${EXAM_TITLE_MAX})`];
    }
    if (!TYPES.includes(b.type)) {
      errors.type = ['Unknown type'];
    }
    if (!Number.isInteger(b.questionCount) || b.questionCount < 1 || b.questionCount > EXAM_QUESTIONS_MAX) {
      errors.questionCount = [`1 to ${EXAM_QUESTIONS_MAX} questions`];
    }
    if (b.date !== undefined && !DATE_RE.test(b.date)) {
      errors.date = ['Use YYYY-MM-DD'];
    }
    if (!db.terms.some(t => t.termId === b.termId)) {
      errors.termId = ['Unknown term'];
    }
    if (!find.class(b.classId)) {
      errors.classId = ['Unknown class'];
    }
    const ids = b.fileIds ?? [];
    if (ids.length > 2 || new Set(ids).size !== ids.length) {
      errors.fileIds = ['Use up to two distinct files: the paper and the answer key'];
    }
    if (Object.keys(errors).length > 0) {
      return { error: problem(422, 'INVALID_FIELDS', 'Check the form', errors) };
    }
    if (!db.teachingAssignments.some(a => a.teacherId === user.id && a.classId === b.classId)) {
      return { error: problem(403, 'CLASS_NOT_ASSIGNED', 'You do not teach this class') };
    }
    const files = ids.map(fileId => db.files.find(f => f.fileId === fileId && f.ownerId === user.id));
    if (files.some(f => !f)) {
      return { error: problem(422, 'INVALID_FIELDS', 'Check the form', { fileIds: ['Unknown file'] }) };
    }
    return { title, files: files.map(f => ({ fileId: f!.fileId, name: f!.name })) };
  }

  registerMockHandler(endpoints.exams.create, req =>
    withCaller(req, user => {
      if (!isTeacher(user)) {
        return problem(403, 'FORBIDDEN', 'Teachers only');
      }
      const b = req.body;
      const checked = checkExam(user, b);
      if ('error' in checked) {
        return checked.error;
      }
      const exam: SeedTeacherExam = {
        id: nextId('texam'),
        teacherId: user.id,
        classId: b.classId,
        termId: b.termId,
        title: checked.title,
        type: b.type,
        questionCount: b.questionCount,
        status: 'draft',
        date: b.date ?? null,
        gradingMode: MODE[b.type as TeacherExamType],
        files: checked.files,
      };
      db.teacherExams.unshift(exam);
      return { status: 201, body: { id: exam.id, status: exam.status } };
    }),
  );

  // C44: edit a draft. Term and class course stay as they were (400 EXAM_INVALID); another status is 409 EXAM_CONFLICT.
  // Sending no fileIds keeps the files; sending some replaces both.
  registerMockHandler(endpoints.exams.update, req =>
    withCaller(req, user => {
      const own = ownExam(user, String(req.path.id));
      if ('error' in own) {
        return own.error;
      }
      const e = own.exam;
      if (e.status !== 'draft') {
        return problem(409, 'EXAM_CONFLICT', 'Only a draft can be edited');
      }
      const b = req.body;
      if (b.termId !== e.termId) {
        return problem(400, 'EXAM_INVALID', 'The term and course are fixed for a draft.');
      }
      const checked = checkExam(user, b);
      if ('error' in checked) {
        return checked.error;
      }
      e.classId = b.classId;
      e.title = checked.title;
      e.type = b.type;
      e.questionCount = b.questionCount;
      e.date = b.date ?? null;
      e.gradingMode = MODE[b.type as TeacherExamType];
      if (b.fileIds?.length) {
        e.files = checked.files;
      }
      return { body: { id: e.id, status: e.status } };
    }),
  );

  registerMockHandler(endpoints.exams.detail, req =>
    withCaller(req, user => {
      const own = ownExam(user, String(req.path.id));
      if ('error' in own) {
        return own.error;
      }
      const e = own.exam;
      const body: TeacherExamDetail = {
        ...summary(e),
        classId: e.classId,
        termId: e.termId,
        gradingMode: e.gradingMode,
        files: e.files,
        reviewedAt: e.reviewedAt ?? null,
        reviewApproved: e.reviewApproved ?? null,
        rejectionReason: e.rejectionReason ?? null,
      };
      return { body };
    }),
  );

  registerMockHandler(endpoints.exams.publish, req =>
    withCaller(req, user => {
      const own = ownExam(user, String(req.path.id));
      if ('error' in own) {
        return own.error;
      }
      const e = own.exam;
      if (e.status !== 'draft') {
        return problem(409, 'EXAM_CONFLICT', 'Only a draft can be published');
      }
      if (e.files.length < 2) {
        return problem(422, 'EXAM_INCOMPLETE', 'Attach the exam document and the answer key first');
      }
      e.status = 'published';
      return { body: { status: 'published' as const } };
    }),
  );

  registerMockHandler(endpoints.exams.autoGrade, req =>
    withCaller(req, user => {
      const own = ownExam(user, String(req.path.id));
      if ('error' in own) {
        return own.error;
      }
      const e = own.exam;
      if (e.type !== 'mcq') {
        return problem(422, 'NOT_MCQ', 'Only multiple-choice exams are auto-graded');
      }
      if (e.status !== 'published') {
        return problem(409, 'NOT_PUBLISHED', 'Publish the exam first');
      }
      e.status = 'graded';
      return { body: { status: 'graded' as const } };
    }),
  );

  registerMockHandler(endpoints.exams.submissions, req =>
    withCaller(req, user => {
      const own = ownExam(user, String(req.path.id));
      return 'error' in own ? own.error : { body: { submissions: [] } };
    }),
  );

  registerMockHandler(endpoints.exams.uploadPaper, req =>
    withCaller(req, user => {
      if (!isTeacher(user)) {
        return problem(403, 'FORBIDDEN', 'Teachers only');
      }
      const itemId = String(req.path.itemId);
      const task = db.paperTasks.find(t => t.examSessionItemId === itemId && t.teacherId === user.id);
      if (!task) {
        return problem(403, 'CLASS_NOT_ASSIGNED', 'You are not the author of this paper');
      }
      if (task.status !== 'pending' && task.status !== 'rejected') {
        return problem(409, 'ALREADY_SUBMITTED', 'The paper was already submitted');
      }
      const mine = (id: unknown, purpose: string) => db.files.some(f => f.fileId === id && f.ownerId === user.id && f.purpose === purpose);
      const errors: Record<string, string[]> = {};
      if (!mine(req.body.paperFileId, 'examPaper')) {
        errors.paperFileId = ['Upload the exam paper (PDF)'];
      }
      if (!mine(req.body.answerKeyFileId, 'answerKey')) {
        errors.answerKeyFileId = ['Upload the answer key (PDF)'];
      }
      if (!errors.paperFileId && req.body.paperFileId === req.body.answerKeyFileId) {
        errors.answerKeyFileId = ['The paper and the answer key must be two different files'];
      }
      if (Object.keys(errors).length > 0) {
        return problem(422, 'INVALID_FIELDS', 'Check the form', errors);
      }
      task.status = 'awaitingReview';
      task.rejectionReason = null;
      return { status: 201, body: { status: 'awaitingReview' as const } };
    }),
  );
}
