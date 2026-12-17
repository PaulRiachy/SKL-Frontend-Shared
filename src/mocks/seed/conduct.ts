// Conduct notes seed (prototype S `conduct` @1887, data @973; spec-screens #20 example cn-802).
// Omar (stu-1041) has the 4 prototype notes: 2 positive, 2 concerns, 0 warnings. Maya (stu-3188) has a
// warning and a detention so the parent app (C24) shows both red types. Grades are per term.
// No native imports (the Postman export loads this in Node).
import type { ConductNoteType } from '../../api/types/conduct';

export interface SeedConductNote {
  id: string;
  studentId: string;
  termId: string;
  type: ConductNoteType;
  category: string;
  text: string;
  /** The author: a teacher user id, or `office` for the administration. */
  byUserId: string;
  date: string;
  parentNotified: boolean;
  /** Parent acknowledgement (C24/C25 mutate it). */
  acknowledged: boolean;
  replySent: boolean;
}

export interface SeedConductGrade {
  grade: string;
  /** The homeroom teacher who set it. */
  byUserId: string;
}

/** studentId → termId → conduct grade. */
export const CONDUCT_GRADES: Record<string, Record<string, SeedConductGrade>> = {
  'stu-1041': { 'term-1': { grade: 'Very good', byUserId: 'u-301' } },
  'stu-3188': { 'term-1': { grade: 'Good', byUserId: 'u-311' } },
};

export const CONDUCT_NOTES: SeedConductNote[] = [
  // ---- Omar (EB9 B) -------------------------------------------------------------------------------
  {
    id: 'cn-805',
    studentId: 'stu-1041',
    termId: 'term-1',
    type: 'positive',
    category: 'Behaviour',
    text: 'Helped organise the Independence Day ceremony rehearsal.',
    byUserId: 'u-308',
    date: '2026-11-13',
    parentNotified: false,
    acknowledged: false,
    replySent: false,
  },
  {
    id: 'cn-803',
    studentId: 'stu-1041',
    termId: 'term-1',
    type: 'concern',
    category: 'Punctuality',
    text: 'Arrived late to P1 (08:05).',
    byUserId: 'office',
    date: '2026-11-12',
    parentNotified: true,
    acknowledged: false,
    replySent: false,
  },
  {
    id: 'cn-802',
    studentId: 'stu-1041',
    termId: 'term-1',
    type: 'concern',
    category: 'Homework',
    text: 'Map exercise not handed in.',
    byUserId: 'u-307',
    date: '2026-11-11',
    parentNotified: true,
    acknowledged: false,
    replySent: false,
  },
  {
    id: 'cn-801',
    studentId: 'stu-1041',
    termId: 'term-1',
    type: 'positive',
    category: 'Participation',
    text: 'Excellent explanation of rationalising denominators to the class.',
    byUserId: 'u-301',
    date: '2026-11-10',
    parentNotified: false,
    acknowledged: false,
    replySent: false,
  },
  // ---- Maya (EB6 A) -------------------------------------------------------------------------------
  {
    id: 'cn-812',
    studentId: 'stu-3188',
    termId: 'term-1',
    type: 'detention',
    category: 'Behaviour',
    text: 'Detention on Friday 20 November, 14:30–15:30, for repeated disruption in class.',
    byUserId: 'office',
    date: '2026-11-13',
    parentNotified: true,
    acknowledged: false,
    replySent: false,
  },
  {
    id: 'cn-811',
    studentId: 'stu-3188',
    termId: 'term-1',
    type: 'warning',
    category: 'Behaviour',
    text: 'Talking during the French dictation after two reminders.',
    byUserId: 'u-311',
    date: '2026-11-09',
    parentNotified: true,
    acknowledged: true,
    replySent: false,
  },
  {
    id: 'cn-810',
    studentId: 'stu-3188',
    termId: 'term-1',
    type: 'positive',
    category: 'Art',
    text: 'Beautiful cedar collage for the Independence Day display.',
    byUserId: 'u-312',
    date: '2026-11-05',
    parentNotified: false,
    acknowledged: false,
    replySent: false,
  },
  // ---- Roster students (C36, prototype T `conductNotes` @1486): Ms. Khoury's own notes about her classes ----
  {
    id: 'cn-820',
    studentId: 'stu-9b06',
    termId: 'term-1',
    type: 'positive',
    category: 'Participation',
    text: "Solved the Thales problem at the board and explained it clearly to the class.",
    byUserId: 'u-301',
    date: '2026-11-16',
    parentNotified: false,
    acknowledged: false,
    replySent: false,
  },
  {
    id: 'cn-821',
    studentId: 'stu-9b04',
    termId: 'term-1',
    type: 'concern',
    category: 'Homework',
    text: "Exercises p.84 not submitted — second missing homework this month.",
    byUserId: 'u-301',
    date: '2026-11-13',
    parentNotified: true,
    acknowledged: false,
    replySent: false,
  },
  {
    id: 'cn-822',
    studentId: 'stu-9a07',
    termId: 'term-1',
    type: 'warning',
    category: 'Phone use',
    text: "Used phone during the radicals quiz. Phone kept at the supervisor's office until 14:20.",
    byUserId: 'u-301',
    date: '2026-11-12',
    parentNotified: true,
    acknowledged: false,
    replySent: false,
  },
  {
    id: 'cn-823',
    studentId: 'stu-9b03',
    termId: 'term-1',
    type: 'concern',
    category: 'Punctuality',
    text: "Late to P1 three times this week (traffic from Jounieh mentioned).",
    byUserId: 'office',
    date: '2026-11-11',
    parentNotified: true,
    acknowledged: false,
    replySent: false,
  },
  {
    id: 'cn-824',
    studentId: 'stu-s102',
    termId: 'term-1',
    type: 'positive',
    category: 'Homework',
    text: "Very neat and complete work on the second-degree equations series.",
    byUserId: 'u-301',
    date: '2026-11-10',
    parentNotified: false,
    acknowledged: false,
    replySent: false,
  },
  {
    id: 'cn-825',
    studentId: 'stu-9a01',
    termId: 'term-1',
    type: 'detention',
    category: 'Behaviour',
    text: "Disrupted class after two warnings. Detention Friday 13 Nov, 14:20 – 15:10.",
    byUserId: 'u-301',
    date: '2026-11-09',
    parentNotified: true,
    acknowledged: false,
    replySent: false,
  },
];
