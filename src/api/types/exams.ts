// §6k Exam timetable (docs/reference/spec-exams.md #56, spec-screens.md #19). Students and parents get
// the session (countdown, seat, syllabus, rules, completed, official exams); teachers get the classes per
// exam and whether they invigilate. "Add to calendar" and "Remind me" are local (no request).
// ADR-021: items carry `examSessionItemId` (rules table; the screen example says `id`), and the optional
// The chip code comes from `subjectCodeFor` (no `subjectCode` since C41).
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

/** Wire values (backend ExamReader, 2026-12): `uploaded` is sent as `awaitingReview`. */
export type PaperStatus = 'pending' | 'awaitingReview' | 'approved' | 'rejected';
export type ApprovalState = 'pending' | 'approved' | 'rejected';
export type SwapStatus = 'pending' | 'approved' | 'rejected' | 'cancelled';

export interface PaperTask {
  examSessionItemId: Uuid;
  title: string;
  dueDate: IsoDate;
  status: PaperStatus;
  /** Null until someone reviews it. */
  reviewer?: string | null;
  /** Only on a rejected paper (C44). */
  rejectionReason?: string | null;
}

/** One side of a swap, as the backend freezes it in the request (C44). */
export interface SwapDuty {
  dutyId: Uuid;
  date: IsoDate;
  start: IsoTime;
  end: IsoTime;
  room: string;
}

/** Full swap request (create, update, detail, list, decision, cancel). It carries no names: only ids and both duties. */
export interface SwapRequest {
  id: Uuid;
  dutyId: Uuid;
  requesterId: Uuid;
  replacementDutyId: Uuid;
  replacementTeacherId: Uuid;
  reason: string;
  status: SwapStatus;
  colleagueApproval: ApprovalState;
  coordinatorApproval: ApprovalState;
  /** Sent back with the colleague's decision; a stale one answers 409. */
  revision: number;
  requestedAt: string;
  colleagueDecidedAt?: string | null;
  resolvedAt?: string | null;
  duty: SwapDuty;
  replacementDuty: SwapDuty;
}

/** What `invigilation.mine` puts on a duty: the active swap, short form. */
export type DutySwap = Pick<SwapRequest, 'id' | 'status' | 'colleagueApproval' | 'coordinatorApproval' | 'revision'>;

export interface SwapRequestsResponse {
  incoming: SwapRequest[];
  outgoing: SwapRequest[];
}

export interface SwapDecisionBody {
  approved: boolean;
  revision: number;
}

export interface InvigilationDuty {
  dutyId: Uuid;
  date: IsoDate;
  start: IsoTime;
  end: IsoTime;
  exam: string;
  room: string;
  coInvigilator?: string | null;
  swap?: DutySwap | null;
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
  /** The colleague's duties the caller can take in exchange (C44). */
  duties: SwapDuty[];
}

export interface SwapCandidatesResponse {
  items: SwapCandidate[];
}

export interface SwapRequestBody {
  replacementTeacherId: Uuid;
  /** One of the colleague's `swapCandidates[].duties` (C44: duty for duty). */
  replacementDutyId: Uuid;
  reason: string;
}

export const SWAP_REASON_MAX = 1000;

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
  /** Needed only when the teacher has more than one course in the class (C44). */
  classCourseId?: Uuid;
  title: string;
  type: TeacherExamType;
  questionCount: number;
  termId: Uuid;
  date?: IsoDate;
  fileIds?: Uuid[];
}

export const EXAM_TITLE_MAX = 120;
export const EXAM_QUESTIONS_MAX = 200;

/** The backend sends the id only; the mock adds a name. A draft is complete with two files: paper and answer key. */
export interface ExamFile {
  fileId: Uuid;
  name?: string;
}

export interface TeacherExamDetail extends TeacherExamSummary {
  /** Our addition (mock only): the live backend sends `classCourseId` and no `classId`; see `resolveExamClassId` in the Teacher app (C50). */
  classId?: Uuid;
  classCourseId?: Uuid;
  termId: Uuid;
  gradingMode: GradingMode;
  files: ExamFile[];
  /** The CMS reviews published exams (C44). Null until reviewed. */
  reviewedAt?: string | null;
  reviewApproved?: boolean | null;
  rejectionReason?: string | null;
}

/** Create and edit answer `{id, status}`: refetch the list. */
export interface SaveExamResponse {
  id: Uuid;
  status: TeacherExamStatus;
}

/** PUT /exams/{id}: draft only; term and course are fixed. */
export type UpdateExamRequest = CreateExamRequest;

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
