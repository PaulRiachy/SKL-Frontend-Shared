// §6i Grades, student side (docs/reference/spec-grades.md #39–#40, spec-screens.md #14–#15). Averages are
// out of 20, stored by the server on publish (never computed by the app). `mention` is the server's value
// (ADR-010 enum); screens show it as-is, tone comes from `toneFor20(average)`.
// ADR-023: `generalAverage`/`mention` and a subject's `average`/`mention` are null before any published
// mark; `trend` lists the PAST terms only (the current term is `generalAverage`).
// The teacher gradebook (#41–#48) is typed in C31.
import type { Mention } from '../../utils/format';
import type { IsoDate, Uuid } from './common';

export interface GradesQuery {
  /** Default: the active term. */
  termId?: Uuid;
}

export interface TermAverage {
  /** Server label, e.g. "EB8 T3". */
  term: string;
  average: number;
}

export interface GradeSubject {
  subjectId: Uuid;
  name: string;
  /** Subject code for the chip colour ("M", "Ar"…). The spec example omits it on PE. */
  code: string | null;
  teacher: string | null;
  /** Null: no published mark yet (ADR-023). */
  average: number | null;
  mention: Mention | null;
  /** Number of published marks. */
  marks: number | null;
  /** 0 = not counted in the general average (PE). */
  coefficient: number;
}

export interface StudentGrades {
  /** Coefficient-weighted; null before any published mark (ADR-023). */
  generalAverage: number | null;
  mention: Mention | null;
  /** Omitted for students when the CMS setting is off. */
  rank: number | null;
  classSize: number | null;
  deltaFromLastTerm: number | null;
  trend: TermAverage[];
  subjects: GradeSubject[];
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
}

/** #40: published assessments only; drafts never reach students or parents. */
export interface SubjectGrades {
  subject: string;
  teacher: string;
  average: number | null;
  mention: Mention | null;
  assessments: PublishedAssessment[];
}
