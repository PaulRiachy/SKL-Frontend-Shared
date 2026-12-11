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
  subjectCode: string | null;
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
  subjectCode: string | null;
}

export interface ExamRule {
  title: string;
  description: string | null;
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
  nextExam: NextExam | null;
  items: ExamItem[];
  completed: CompletedExam[];
  rules: ExamRule[];
  official: OfficialExam[];
  note: string | null;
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
