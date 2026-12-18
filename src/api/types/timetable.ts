// §6d Timetable (docs/reference/spec-timetable-calendar.md #17, spec-screens.md #06).
// One week per request: the weekly pattern (timetable_slots) merged with one-off changes.
import type { IsoDate, IsoTime, Uuid } from './common';

export interface TimetableQuery {
  /** S/P pass it; teachers omit it (their own timetable). */
  studentId?: Uuid;
  /** Must be a Monday, else 400. */
  weekOf: IsoDate;
}

export interface TimetableLesson {
  type: 'period';
  period: number;
  start: IsoTime;
  end: IsoTime;
  subject: string;
  code: string;
  /** Students and parents. */
  teacher?: string | null;
  /** Teachers get the class instead of the teacher. */
  className?: string | null;
  room?: string | null;
  online?: boolean | null;
  joinUrl?: string | null;
}

export interface TimetableBreak {
  type: 'break';
  label?: string | null;
  start: IsoTime;
  end: IsoTime;
}

export type TimetablePeriod = TimetableLesson | TimetableBreak;

export interface TimetableDay {
  date: IsoDate;
  periods: TimetablePeriod[];
}

export interface TimetableWeek {
  weekOf: IsoDate;
  dayStart: IsoTime;
  dayEnd: IsoTime;
  days: TimetableDay[];
}
