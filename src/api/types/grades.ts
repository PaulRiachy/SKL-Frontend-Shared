// §6i Grades, student side (docs/reference/spec-grades.md #39–#40, spec-screens.md #14–#15). Averages are
// out of 20, stored by the server on publish (never computed by the app). `mention` is the server's value
// (ADR-010 enum); screens show it as-is, tone comes from `toneFor20(average)`.
// ADR-023: `generalAverage`/`mention` and a subject's `average`/`mention` are null before any published
// mark; `trend` lists the PAST terms only (the current term is `generalAverage`).
// Teacher gradebook (#41–#48, spec-screens #51–#55, C31): fields marked "assumed" are our proposal (ADR-039).
import type { Mention } from '../../utils/format';
import type { IsoDate, IsoInstant, Uuid } from './common';

export interface GradesQuery {
  /** Default: the active term. */
  termId?: Uuid;
}

/** The server has the averages ready, is still working them out, or cannot (C41). */
export type CalculationStatus = 'ready' | 'pendingCalculation' | 'unavailable';

export interface TermAverage {
  /** Server label, e.g. "EB8 T3". */
  term: string;
  average: number;
}

export interface GradeSubject {
  subjectId: Uuid;
  name: string;
  /** Subject code for the chip colour ("M", "Ar"…). The spec example omits it on PE. */
  code?: string | null;
  teacher?: string | null;
  /** Null: no published mark yet (ADR-023). */
  average?: number | null;
  mention?: Mention | null;
  /** Number of published marks. */
  marks?: number | null;
  /** 0 = not counted in the general average (PE). */
  coefficient: number;
}

export interface StudentGrades {
  /** Coefficient-weighted; null before any published mark (ADR-023). */
  generalAverage?: number | null;
  mention?: Mention | null;
  /** null for students when the CMS setting is off (ADR-027: the key is always sent). */
  rank?: number | null;
  classSize?: number | null;
  deltaFromLastTerm?: number | null;
  trend: TermAverage[];
  subjects: GradeSubject[];
  calculationStatus?: CalculationStatus | null;
}

export type AssessmentType = 'quiz' | 'test' | 'homework' | 'project' | 'exam';

export interface PublishedAssessment {
  assessmentId: Uuid;
  name: string;
  type: AssessmentType;
  weightPct: number;
  date: IsoDate;
  score: number;
  max: number;
  outOf20: number;
  /** The student was away for it: show "Absent", not a mark (C41). */
  isAbsent?: boolean | null;
}

/** #40: published assessments only; drafts never reach students or parents. */
export interface SubjectGrades {
  subject: string;
  teacher: string;
  average?: number | null;
  mention?: Mention | null;
  assessments: PublishedAssessment[];
  calculationStatus?: CalculationStatus | null;
}

// ---- Teacher gradebook (#41–#48) ----------------------------------------------------------------

export type AssessmentStatus = 'draft' | 'published';
/** `exam` = created from an exam (#77 publish, C37); manual = made in the gradebook. */
export type AssessmentSource = 'manual' | 'exam';

export const ASSESSMENT_TYPES: readonly AssessmentType[] = ['quiz', 'test', 'homework', 'project', 'exam'];
/** Our caps (ADR-039): the spec gives none. */
export const ASSESSMENT_TITLE_MAX = 120;
export const SCORE_FEEDBACK_MAX = 500;

export interface GradebookQuery {
  /** Required (C43): which of the teacher's courses in the class. */
  classCourseId: Uuid;
  /** Default: the active term. */
  termId?: Uuid;
}

export interface GradebookAssessment {
  id: Uuid;
  title: string;
  type: AssessmentType;
  maxScore: number;
  weightPct: number;
  status: AssessmentStatus;
  /** Mean mark out of 20 of the marked students; assumed null when nobody is marked. */
  avg?: number | null;
  source: AssessmentSource;
}

export interface GradebookBreakdownItem {
  assessmentId: Uuid;
  /** Assumed: every assessment of the term is listed, drafts included; null = not marked. */
  score?: number | null;
  maxScore: number;
  /** Assumed (ADR-039): absent ≠ 0, so the sheet can say so. */
  isAbsent: boolean;
}

export interface GradebookStudent {
  studentId: Uuid;
  fullName: string;
  /** Published work only, out of 20; assumed null before any published mark (as ADR-023). */
  termAvg?: number | null;
  mention?: Mention | null;
  breakdown: GradebookBreakdownItem[];
}

/** #41: one response for both tabs and the #52 student breakdown sheet. */
export interface ClassGradebook {
  isTermLocked: boolean;
  /** Assumed null before any published mark. */
  classAvg?: number | null;
  mention?: Mention | null;
  publishedCount: number;
  totalCount: number;
  assessments: GradebookAssessment[];
  students: GradebookStudent[];
}

/** #42 body. */
export interface CreateAssessmentRequest {
  /** Required (C43). Not part of an update. */
  classCourseId: Uuid;
  title: string;
  type: AssessmentType;
  termId: Uuid;
  maxScore: number;
  weightPct: number;
}

export interface CreatedAssessment {
  id: Uuid;
  status: AssessmentStatus;
}

/** #44 body: any of the fields. */
export type UpdateAssessmentRequest = Partial<Omit<CreateAssessmentRequest, 'classCourseId'>>;

/** #44 response: the id plus the fields that changed (spec example). Live (C56) it is the whole row: also `status` and `date`. */
export type UpdatedAssessment = { id: Uuid; status?: AssessmentStatus; date?: string } & UpdateAssessmentRequest;

export interface AssessmentScore {
  studentId: Uuid;
  fullName: string;
  /** null = not marked. */
  score?: number | null;
  isAbsent: boolean;
  /** Assumed nullable: no comment. */
  feedback?: string | null;
  /** Send it back on the next save (C43). A stale one = someone else edited: 409 `SCORE_CONFLICT`, refetch. */
  editToken: string;
}

/** #43. The spec shows `{…, classAverage, gradedCount, totalStudents, scores}`; the "…" is assumed (ADR-039). */
export interface AssessmentDetail {
  id: Uuid;
  title: string;
  termId: Uuid;
  type: AssessmentType;
  maxScore: number;
  weightPct: number;
  source: AssessmentSource;
  status: AssessmentStatus;
  /** Raw points out of `maxScore` (prototype "14.3 /20"); null when nobody is marked. */
  classAverage?: number | null;
  gradedCount: number;
  totalStudents: number;
  scores: AssessmentScore[];
}

/** #46 body. Empty score = not marked; absent is not 0 (spec rule). */
export interface SetScoreRequest {
  /** The row's `editToken` from #43 (C43). */
  editToken: string;
  score?: number | null;
  isAbsent: boolean;
  feedback?: string | null;
}

export interface SetScoreResponse {
  /** Raw points, as #43 `classAverage`; null when nobody is marked. */
  updatedAssessmentAvg?: number | null;
  updatedStudentTermAvg?: number | null;
  mention?: Mention | null;
}

/** #47 body. */
export interface PublishAssessmentRequest {
  publish: boolean;
}

export interface PublishAssessmentResponse {
  status: AssessmentStatus;
  publishedAt?: IsoInstant | null;
  notificationsQueued: number;
}

export interface ExportQuery {
  format: 'csv';
}

/** #48 (C43): the response is the CSV file itself (`text/csv`), not a link. The app downloads it with the token and shares it. */
export interface ExportedCsv {
  /** The file name from `Content-Disposition`, else built from the title. */
  name: string;
  /** The CSV text. */
  text: string;
}
