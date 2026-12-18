// §6k Exam timetable (docs/reference/spec-exams.md #56, spec-screens.md #19). Students and parents get
// the session (countdown, seat, syllabus, rules, completed, official exams); teachers get the classes per
// exam and whether they invigilate. "Add to calendar" and "Remind me" are local (no request).
// ADR-021: items carry `examSessionItemId` (rules table; the screen example says `id`), and the optional
// `subjectCode` is our addition for the subject chip.
import type { IsoDate, IsoTime, Uuid } from './common';

export interface ExamTimetableQuery {
  /** S/P pass it; teachers omit it. */
  studentId?: Uuid;
  /** Default: the active term. */
  termId?: Uuid;
}

export interface NextExam {
  subject: string;
  date: IsoDate;
}

export interface ExamItem {
  examSessionItemId: Uuid;
  subject: string;
  /** ADR-021 (our addition). */
  subjectCode?: string | null;
  date: IsoDate;
  start: IsoTime;
  end: IsoTime;
  room: string;
  seat: string;
  syllabus: string;
}

export interface CompletedExam {
  name: string;
  date: IsoDate;
  /** As marked, e.g. "35/40". */
  result: string;
  outOf20: number;
  /** ADR-021 (our addition). */
  subjectCode?: string | null;
}

export interface ExamRule {
  title: string;
  description?: string | null;
}

export interface OfficialExam {
  name: string;
  /** `YYYY-MM`. */
  month: string;
}

export interface StudentExamTimetable {
  session: string;
  from: IsoDate;
  to: IsoDate;
  nextExam?: NextExam | null;
  items: ExamItem[];
  completed: CompletedExam[];
  rules: ExamRule[];
  official: OfficialExam[];
  note?: string | null;
}

export interface TeacherExamItem {
  id: Uuid;
  subject: string;
  date: IsoDate;
  start: IsoTime;
  end: IsoTime;
  classes: string[];
  room: string;
  isInvigilator: boolean;
}

export interface TeacherExamTimetable {
  items: TeacherExamItem[];
}

/** S/P get the session shape, T the item list (the caller knows its role). */
export type ExamTimetable = StudentExamTimetable | TeacherExamTimetable;

export function isStudentExamTimetable(t: ExamTimetable): t is StudentExamTimetable {
  return 'session' in t;
}

// ── C37: teacher exams, invigilation (spec #57–#67, ADR-045) ──────────────────────────────────────────
// Our additions are marked. The spec gives the shapes loosely; status values are ours to confirm.

export type PaperStatus = 'toUpload' | 'awaitingReview' | 'approved';
export type ApprovalState = 'pending' | 'approved' | 'declined';
export type SwapStatus = 'pending' | 'approved' | 'declined';

export interface PaperTask {
  examSessionItemId: Uuid;
  title: string;
  dueDate: IsoDate;
  status: PaperStatus;
  /** Null until someone reviews it. */
  reviewer?: string | null;
}

export interface SwapRequest {
  id: Uuid;
  replacementTeacherId: Uuid;
  /** Our addition: the colleague's name. */
  replacementName: string;
  reason: string;
  status: SwapStatus;
  colleagueApproval: ApprovalState;
  coordinatorApproval: ApprovalState;
}

export interface InvigilationDuty {
  dutyId: Uuid;
  date: IsoDate;
  start: IsoTime;
  end: IsoTime;
  exam: string;
  room: string;
  coInvigilator?: string | null;
  swap?: SwapRequest | null;
}

export interface InvigilationsResponse {
  paperTasks: PaperTask[];
  duties: InvigilationDuty[];
}

export interface InvigilationsQuery {
  termId?: Uuid;
}

export interface UploadPaperRequest {
  paperFileId: Uuid;
  answerKeyFileId: Uuid;
}

export interface UploadPaperResponse {
  status: 'awaitingReview';
}

export interface SwapCandidate {
  teacherId: Uuid;
  name: string;
}

export interface SwapCandidatesResponse {
  items: SwapCandidate[];
}

export interface SwapRequestBody {
  replacementTeacherId: Uuid;
  reason: string;
}

export const SWAP_REASON_MAX = 200;

export type TeacherExamType = 'mcq' | 'essay' | 'mixed';
export type TeacherExamStatus = 'draft' | 'published' | 'graded';
export type GradingMode = 'auto' | 'manual' | 'autoAndManual';

export interface TeacherExamSummary {
  id: Uuid;
  className: string;
  title: string;
  type: TeacherExamType;
  questionCount: number;
  status: TeacherExamStatus;
  date?: IsoDate | null;
}

export interface TeacherExamsResponse {
  items: TeacherExamSummary[];
}

export interface TeacherExamsQuery {
  termId?: Uuid;
}

export interface CreateExamRequest {
  classId: Uuid;
  title: string;
  type: TeacherExamType;
  questionCount: number;
  termId: Uuid;
  date?: IsoDate;
  fileIds?: Uuid[];
}

export const EXAM_TITLE_MAX = 120;
export const EXAM_QUESTIONS_MAX = 200;

export interface ExamFile {
  fileId: Uuid;
  name: string;
}

export interface TeacherExamDetail extends TeacherExamSummary {
  /** Our addition: for the screen subtitle and the gradebook link. */
  classId: Uuid;
  termId: Uuid;
  gradingMode: GradingMode;
  files: ExamFile[];
  /** Our addition: whether an answer key is attached (publishing needs it). */
  hasAnswerKey: boolean;
}

export interface PublishExamResponse {
  status: 'published';
}

export interface AutoGradeResponse {
  status: 'graded';
}

export interface SubmissionAnswer {
  questionId: Uuid;
  answer: string;
  maxScore: number;
  score?: number | null;
}

export interface ExamSubmission {
  id: Uuid;
  studentId: Uuid;
  status: string;
  answers: SubmissionAnswer[];
}

export interface ExamSubmissionsResponse {
  submissions: ExamSubmission[];
}
