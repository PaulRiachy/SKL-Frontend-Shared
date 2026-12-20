// §6c Home (docs/reference/spec-home.md, spec-screens.md #04).
// The spec examples elide the forChild / recentActivity item fields ("…"); the fields marked
// "assumed" are our proposal (camelCase `type` values as in the example, not the table's NEXT_EXAM).
import type { IsoDate, IsoInstant, IsoTime, Uuid } from './common';

// ---- GET /students/{studentId}/home (#15) -------------------------------------------------------

export interface HomeStudent {
  id: Uuid;
  fullName: string;
  class: string;
}

export interface HomeNextExam {
  subject: string;
  date: IsoDate;
  start: IsoTime;
}

export type StudentHomeCard =
  | { type: 'newMaterials'; count: number }
  | { type: 'agenda'; homeworkToDo: number; lastUnsigned: IsoDate | null }
  | { type: 'attendance'; rate: number; late: number; excused: number }
  | { type: 'positiveNote'; by: string; text: string };

export interface StudentHome {
  student: HomeStudent;
  termAverage?: number | null;
  homeworkDue: number;
  nextExam?: HomeNextExam | null;
  cards: StudentHomeCard[];
}

export type ForChildType =
  | 'nextExam'
  | 'agendaUnsigned'
  | 'classMaterials'
  | 'missingHomework'
  | 'permissionSlip'
  | 'meeting'
  | 'unreadNotifications';

/** One row of the parent's "For {child}" list. Fields after `title` are assumed. */
export interface ForChildItem {
  type: ForChildType;
  title: string;
  detail?: string | null;
  count?: number | null;
  date?: IsoDate | null;
}

/** Assumed fields: `{type, title, at}`. */
export interface RecentActivityItem {
  type: 'checkIn' | 'grade' | 'homework' | 'agendaSigned' | 'conduct' | 'payment';
  title: string;
  at: IsoInstant;
}

export interface FeesSummary {
  totalDue: number;
  nextDueDate?: IsoDate | null;
}

/** What a parent receives: the student shape plus these keys (null for students, ADR-027). */
export interface ParentHome extends StudentHome {
  kpis: { attendancePct: number | null; termAverage: number | null };
  forChild: ForChildItem[];
  recentActivity: RecentActivityItem[];
  feesSummary: FeesSummary;
}

/** Parent-only keys are null for students so one type covers both roles (ADR-027). */
export type StudentHomeResponse = StudentHome & { [K in Exclude<keyof ParentHome, keyof StudentHome>]: ParentHome[K] | null };

// ---- GET /teachers/me/home?date= (#16) ----------------------------------------------------------

export interface TeacherHomeClass {
  classId: Uuid;
  /** Null when the slot has no course name (live, C56). */
  subject: string | null;
  group: string;
  period: string;
  time: IsoTime;
  room: string | null;
  studentsCount: number;
  attendanceSubmitted: boolean;
}

export type NeedsAttentionType = 'lessonLogMissing' | 'agendaUnsigned' | 'toGrade' | 'reportCardsPending';

export interface NeedsAttentionItem {
  type: NeedsAttentionType;
  title: string;
  classId: Uuid | null;
}

export interface TeacherHome {
  /** Null outside a term (live, C56). */
  termLabel: string | null;
  teacher: { id: Uuid; fullName: string; displayName: string };
  kpis: { classesToday: number; totalStudents: number; toGrade: number; newMessages: number };
  todaysClasses: TeacherHomeClass[];
  needsAttention: NeedsAttentionItem[];
}
