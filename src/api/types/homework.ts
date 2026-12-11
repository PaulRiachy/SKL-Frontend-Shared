// §6h Homework (docs/reference/spec-homework.md #30 #31 #34, spec-screens.md #12 #13).
// Student/parent side only; the teacher shapes (#31 T, #32 #33 #35–#38) land in C33.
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
  subjectCode: string | null;
  teacher: string;
  teacherUserId: Uuid;
  dueAt: IsoInstant;
  status: HomeworkStatus;
  submittedAt: IsoInstant | null;
  /** Handed in after `dueAt`. */
  late: boolean | null;
  score: number | null;
  maxScore: number | null;
  feedback: string | null;
  feedbackBy: string | null;
  /** The teacher sent a reminder ("Reminder sent to your parent"). */
  reminderSentAt: IsoInstant | null;
  redo: HomeworkRedo | null;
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
  subject: string | null;
  /** ADR-022 (our addition). */
  subjectCode: string | null;
  teacher: string;
  /** ADR-022 (our addition, as on #30 rows): "Message teacher" from the sheet (parents, C24). */
  teacherUserId: Uuid | null;
  dueAt: IsoInstant;
  status: HomeworkStatus;
  reminderSentAt: IsoInstant | null;
  instructions: string;
  submission: HomeworkSubmission | null;
  mark: number | null;
  /** ADR-022 (our addition): the homework's max mark. */
  maxScore: number | null;
  feedback: string | null;
  /** ADR-022 (our addition). */
  feedbackBy: string | null;
  redo: HomeworkRedo | null;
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
