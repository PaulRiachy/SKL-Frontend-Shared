// Teacher report-card drafts (C32, ADR-040; prototype teacher-app.html `rcState`, `RC_OVR`, `HOMEROOM`).
// One row per class + student for the active term. Only the rows the prototype seeds are listed; any other
// student starts as an empty `draft` (the handler creates it on first use). Marks are a pure function of the
// student, so the checklist, the editor and the ranking always agree.
import type { Mention } from '../../utils/format';
import type { ReportCardStatus } from '../../api/types/reportCards';

export interface SeedTeacherCard {
  classId: string;
  termId: string;
  studentId: string;
  status: ReportCardStatus;
  /** subject code → the subject teacher's comment. */
  subjectComments: Record<string, string>;
  homeroomComment: string;
  conduct: Mention | null;
  effort: Mention | null;
  approvedBy: string | null;
}

/** Card id: stable and readable in the mock ("rc-t-cls-eb9b-stu-1041"). */
export const teacherCardId = (classId: string, studentId: string) => `rc-t-${classId}-${studentId}`;

export const COORDINATOR_NAME = 'Mrs. Nada Frem';

/** Prototype averages for the EB9 B roster (first names are the roster's). */
const EB9B_AVERAGES: Record<string, number> = {
  'Aya Hassan': 17.36,
  'Karim Mansour': 15.9,
  'Lina Tannous': 11.43,
  'Nour Bishara': 7.71,
  'Omar Haddad': 15.6,
  'Rana Saad': 17.8,
  'Sami Farah': 12.56,
  'Tala Aoun': 11.84,
};

/** Deterministic average /20 for any roster student: the prototype's number, else 9.0–19.0 from the id. */
export function seedAverage(classId: string, studentId: string, fullName: string): number {
  if (classId === 'cls-eb9b' && EB9B_AVERAGES[fullName] !== undefined) {
    return EB9B_AVERAGES[fullName];
  }
  let h = 0;
  for (const ch of `${classId}${studentId}`) {
    h = (h * 31 + ch.charCodeAt(0)) % 997;
  }
  return Math.round((9 + (h % 100) / 10) * 100) / 100;
}

/** Offsets around the average for the seven academic subjects (they sum to 0); PE follows the average. */
const OFFSETS = [0.6, -0.4, 0.8, -0.9, 0.3, -0.5, 0.1];

/** Subject mark /20 for the n-th subject of the class (0-based, PE and any extra subject last). */
export function seedMark(average: number, index: number): number {
  const raw = average + (OFFSETS[index] ?? 0);
  return Math.round(Math.min(20, Math.max(0, raw)) * 10) / 10;
}

/** Class average of one subject (prototype `RC_CLASS_AVG.m9b` for EB9 B, else near the mark). */
export const SUBJECT_CLASS_AVG: Record<string, number> = {
  M: 13.9,
  Ar: 13.2,
  Fr: 12.8,
  En: 14.1,
  Ph: 13.5,
  Bi: 14.0,
  Hi: 13.1,
  PE: 15.2,
};

const card = (
  studentId: string,
  status: ReportCardStatus,
  mathsComment: string,
  homeroomComment: string,
  extra: Partial<SeedTeacherCard> = {},
): SeedTeacherCard => ({
  classId: 'cls-eb9b',
  termId: 'term-1',
  studentId,
  status,
  subjectComments: mathsComment ? { M: mathsComment } : {},
  homeroomComment,
  conduct: 'good',
  effort: 'good',
  approvedBy: status === 'approved' ? COORDINATOR_NAME : null,
  ...extra,
});

/** Statuses and comments of the prototype's EB9 B roster (Aya, Karim and Rana approved; Omar and Tala commented). */
export const TEACHER_REPORT_CARDS: SeedTeacherCard[] = [
  card('stu-9b01', 'approved', 'Excellent work, keep it up. Very rigorous in algebra.', 'An exemplary student — bravo Aya.', {
    conduct: 'excellent',
    effort: 'excellent',
  }),
  card('stu-9b02', 'approved', 'Good progress this term.', 'Serious and respectful. Keep going.', {
    conduct: 'veryGood',
    effort: 'veryGood',
  }),
  card('stu-1041', 'commented', 'Good progress this term. Careful with factorisation signs.', 'Good term overall; must stay focused in the Brevet year.', {
    conduct: 'veryGood',
    effort: 'good',
  }),
  card('stu-9b06', 'approved', 'Excellent work, keep it up.', 'Outstanding term. Félicitations.', {
    conduct: 'excellent',
    effort: 'excellent',
  }),
  card('stu-9b08', 'commented', 'Needs to participate more.', 'Capable student; more regular work needed.', {
    conduct: 'good',
    effort: 'good',
  }),
];
