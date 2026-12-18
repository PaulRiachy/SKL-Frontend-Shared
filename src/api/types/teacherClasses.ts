// §6s Teacher classes (docs/reference/spec-teacher-classes-reports.md #107/#108, spec-screens.md #48/#49).
// Fields marked "assumed" are our proposal (ADR-037): the spec gives one example row each.
import type { Mention } from '../../utils/format';
import type { IsoDate, IsoTime, Uuid } from './common';

// ---- GET /teachers/me/classes?filter=&termId= (#107) --------------------------------------------

/** `today` | `all` | a grade code from the list (EB9, S1…). */
export type TeacherClassesFilter = 'today' | 'all' | (string & {});

export interface TeacherClassesQuery {
  filter?: TeacherClassesFilter;
  termId?: Uuid;
}

export interface TeacherClassRow {
  classId: Uuid;
  subjectCode: string;
  subjectName: string;
  /** Class name, e.g. "EB9 B". */
  group: string;
  gradeCode: string;
  room: string;
  /** Assumed nullable: a class with no lesson left this week. */
  nextTime?: IsoTime | null;
  nextPeriod?: string | null;
  studentsCount: number;
  isHomeroom: boolean;
  publishedAssessments: number;
  /** Assumed null before the first published mark (as ADR-023). */
  classAvg?: number | null;
  mention?: Mention | null;
}

export interface TeacherClassesResponse {
  termLabel: string;
  totalAssigned: number;
  classes: TeacherClassRow[];
}

// ---- GET /classes/{classId}?date= (#108) --------------------------------------------------------

export interface ClassDetailQuery {
  date?: IsoDate;
}

/** Assumed: `excused` as in the attendance module; null = roll call not taken yet. */
export type RosterAttendance = 'present' | 'late' | 'absent' | 'excused';

export interface RosterStudent {
  studentId: Uuid;
  fullName: string;
  rollNumber: number;
  todayAttendance?: RosterAttendance | null;
}

export interface ClassDetail {
  classId: Uuid;
  subjectName: string;
  /** Assumed (the "…" in the spec): the code for the subject colour. */
  subjectCode: string;
  group: string;
  room: string;
  /** Assumed (the "…"): drives homeroom-only actions; never inferred on the phone. */
  isHomeroom: boolean;
  stats: { classAvg: number | null; attendanceRate: number; assignmentsCount: number };
  students: RosterStudent[];
}
