// §6h Homework (docs/reference/spec-homework.md #30 #31 #34, spec-screens.md #12 #13).
// Student/parent side (C16) and the teacher side (C33, ADR-041: #31 T, #32 #33 #35–#38).
// `subjectCode`, and the detail's `subject` / `subjectCode` / `teacherUserId` / `maxScore` / `feedbackBy` / `submission`
// shape are our additions (ADR-022, to confirm with the backend): the spec example only shows `submission: null`.
import type { IsoInstant, Uuid } from './common';

/** Worked out by the server in one SQL CASE: none + past due → missing; none → todo; submitted; marked. */
export type HomeworkStatus = 'todo' | 'missing' | 'submitted' | 'marked';

/** The teacher returned the hand-in for redo (#37): status is back to todo/missing. */
export interface HomeworkRedo {
  reason: string;
  at: IsoInstant;
}

export interface HomeworkCounts {
  todo: number;
  missing: number;
  submitted: number;
  marked: number;
}

export interface StudentHomeworkQuery {
  /** Omitted = the active term. */
  termId?: string;
}

/** #30 one row of GET /students/{studentId}/homework. */
export interface StudentHomeworkItem {
  homeworkId: Uuid;
  title: string;
  subject: string;
  /** ADR-022 (our addition, as on agenda rows, ADR-021): the CMS subject code for the avatar. */
  subjectCode?: string | null;
  teacher: string;
  teacherUserId: Uuid;
  dueAt: IsoInstant;
  status: HomeworkStatus;
  submittedAt?: IsoInstant | null;
  /** Handed in after `dueAt`. */
  late?: boolean | null;
  score?: number | null;
  maxScore?: number | null;
  feedback?: string | null;
  feedbackBy?: string | null;
  /** The teacher sent a reminder ("Reminder sent to your parent"). */
  reminderSentAt?: IsoInstant | null;
  redo?: HomeworkRedo | null;
}

/** #30 response. The whole term at once; the chips filter on the phone. */
export interface StudentHomeworkList {
  counts: HomeworkCounts;
  items: StudentHomeworkItem[];
}

export interface HomeworkDetailQuery {
  /** Parents pass the child; students may omit it (the caller). */
  studentId?: string;
}

export interface HomeworkSubmissionFile {
  fileId: Uuid;
  name: string;
  contentType: string;
}

/** ADR-022 (assumed shape): the student's active hand-in. */
export interface HomeworkSubmission {
  submissionId: Uuid;
  submittedAt: IsoInstant;
  late: boolean;
  files: HomeworkSubmissionFile[];
}

/** #31 S/P response: one homework with instructions, the student's submission, mark and feedback. */
export interface HomeworkDetail {
  id: Uuid;
  title: string;
  /** ADR-022 (our addition). */
  subject?: string | null;
  /** ADR-022 (our addition). */
  subjectCode?: string | null;
  teacher: string;
  /** ADR-022 (our addition, as on #30 rows): "Message teacher" from the sheet (parents, C24). */
  teacherUserId?: Uuid | null;
  dueAt: IsoInstant;
  status: HomeworkStatus;
  reminderSentAt?: IsoInstant | null;
  instructions: string;
  submission?: HomeworkSubmission | null;
  mark?: number | null;
  /** ADR-022 (our addition): the homework's max mark. */
  maxScore?: number | null;
  feedback?: string | null;
  /** ADR-022 (our addition). */
  feedbackBy?: string | null;
  redo?: HomeworkRedo | null;
}

/** #34 body. Send with an Idempotency-Key (one per hand-in). */
export interface HandInRequest {
  fileIds: Uuid[];
}

export interface HandInResponse {
  submissionId: Uuid;
  status: 'submitted';
  late: boolean;
  submittedAt: IsoInstant;
}

// ---- Teacher side (C33, ADR-041: shapes the spec only sketches are assumed) ---------------------------

/** #32 one row of GET /classes/{classId}/homework. `submittedCount` = handed in (marked ones included). */
export interface ClassHomeworkItem {
  id: Uuid;
  title: string;
  /** Due date, YYYY-MM-DD. */
  dueDate: string;
  maxMark: number;
  submittedCount: number;
  markedCount: number;
  totalStudents: number;
}

export interface ClassHomeworkList {
  items: ClassHomeworkItem[];
}

/** #33 body. */
export interface CreateHomeworkRequest {
  classId: Uuid;
  title: string;
  instructions: string;
  /** YYYY-MM-DD. */
  dueDate: string;
  maxMark: number;
}

/** #33 201 response (assumed: the new row of #32). */
export type CreateHomeworkResponse = ClassHomeworkItem;

/** One student row of the teacher's #31. `status` is the student's status (todo/missing/submitted/marked). */
export interface HomeworkStudentRow {
  studentId: Uuid;
  fullName: string;
  submissionId?: Uuid | null;
  status: HomeworkStatus;
  late: boolean;
  mark?: number | null;
  /** The teacher sent a reminder. */
  reminderSentAt?: IsoInstant | null;
}

/** #31 T response: the homework with the class counts and one row per student. */
export interface TeacherHomeworkDetail {
  id: Uuid;
  classId: Uuid;
  title: string;
  instructions: string;
  /** YYYY-MM-DD. */
  dueDate: string;
  dueAt: IsoInstant;
  maxMark: number;
  totalStudents: number;
  submittedCount: number;
  lateCount: number;
  notSubmittedCount: number;
  markedCount: number;
  students: HomeworkStudentRow[];
}

/** An archived hand-in kept in the history (#35, #37). */
export interface HomeworkHistoryEntry {
  submissionId: Uuid;
  submittedAt: IsoInstant;
  archivedAt: IsoInstant;
  reason: string;
  files: HomeworkSubmissionFile[];
}

/** #35 one student's row. */
export interface StudentSubmission {
  homeworkId: Uuid;
  studentId: Uuid;
  fullName: string;
  title: string;
  /** YYYY-MM-DD. */
  dueDate: string;
  submissionId?: Uuid | null;
  status: HomeworkStatus;
  late: boolean;
  submittedAt?: IsoInstant | null;
  maxMark: number;
  mark?: number | null;
  feedback?: string | null;
  reminderSentAt?: IsoInstant | null;
  files: HomeworkSubmissionFile[];
  history: HomeworkHistoryEntry[];
}

/** #36 body: mark 0..max (decimals allowed). */
export interface ReviewSubmissionRequest {
  mark: number;
  feedback: string;
}

export interface ReviewSubmissionResponse {
  status: 'marked';
  returnedAt: IsoInstant;
}

/** #37 body. */
export interface RequestRedoRequest {
  reason: string;
}

/** #38 body: omit `studentIds` = everyone pending. */
export interface RemindRequest {
  studentIds?: Uuid[];
  notifyStudent: boolean;
  notifyParent: boolean;
}

export interface RemindResponse {
  studentCount: number;
}

export const HOMEWORK_FEEDBACK_MAX = 500;
export const HOMEWORK_TITLE_MAX = 120;
export const HOMEWORK_MAX_MARK_CAP = 100;
