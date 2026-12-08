// Homework seed (prototype S `homework` @886, spec #30): the minimal rows the agenda needs (C15).
// C16 extends this file (instructions, max marks, submissions). Ids hw-412 / hw-418 match seed/calendar.ts,
// hw-371 the spec #22 example. Statuses are stored per student, as the server's SQL CASE would return them.

export type SeedHomeworkStatus = 'todo' | 'missing' | 'submitted' | 'marked';

export interface SeedHomework {
  homeworkId: string;
  classId: string;
  subjectCode: string;
  title: string;
  /** The agenda day it was set ("Given today"). */
  givenOn: string;
  /** Due date ("Due today"). */
  due: string;
}

export interface SeedHomeworkState {
  status: SeedHomeworkStatus;
  late?: boolean;
}

export const HOMEWORK: SeedHomework[] = [
  { homeworkId: 'hw-412', classId: 'cls-eb9b', subjectCode: 'M', title: "Thales' theorem worksheet", givenOn: '2026-11-12', due: '2026-11-18' },
  { homeworkId: 'hw-418', classId: 'cls-eb9b', subjectCode: 'M', title: 'Factorisation problems', givenOn: '2026-11-16', due: '2026-11-23' },
  { homeworkId: 'hw-366', classId: 'cls-eb9b', subjectCode: 'Hi', title: "Map exercise — Lebanon's regions", givenOn: '2026-11-09', due: '2026-11-10' },
  { homeworkId: 'hw-371', classId: 'cls-eb9b', subjectCode: 'M', title: 'Exercises p.84 — Radicals', givenOn: '2026-11-10', due: '2026-11-12' },
  { homeworkId: 'hw-368', classId: 'cls-eb9b', subjectCode: 'Fr', title: 'Résumé — Le Petit Prince ch.1–5', givenOn: '2026-11-09', due: '2026-11-13' },
  { homeworkId: 'hw-369', classId: 'cls-eb9b', subjectCode: 'Ph', title: 'Lab report — Density', givenOn: '2026-11-09', due: '2026-11-12' },
];

/** homeworkId → studentId → state. A student with no row has status `todo` (or `missing` once past due). */
export const HOMEWORK_STATE: Record<string, Record<string, SeedHomeworkState>> = {
  'hw-412': { 'stu-1041': { status: 'todo' } },
  'hw-418': { 'stu-1041': { status: 'todo' } },
  'hw-366': { 'stu-1041': { status: 'missing' } },
  'hw-371': { 'stu-1041': { status: 'marked' } },
  'hw-368': { 'stu-1041': { status: 'marked', late: true } },
  'hw-369': { 'stu-1041': { status: 'marked' } },
};
