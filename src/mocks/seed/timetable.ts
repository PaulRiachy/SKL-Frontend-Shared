// Timetable seed (spec #17): bell times and the weekly pattern per class (`timetable_slots`).
// Times, rooms and Monday's EB9 B order come from the student prototype ("Now · Period 2 · ends 09:30",
// "Rest of today" P3–P7). Teachers come from TEACHING_ASSIGNMENTS, so the teacher view is derived.

export const DAY_START = '07:50';
export const DAY_END = '14:20';

export interface Bell {
  period: number;
  start: string;
  end: string;
}

export const BELLS: Bell[] = [
  { period: 1, start: '07:50', end: '08:40' },
  { period: 2, start: '08:40', end: '09:30' },
  { period: 3, start: '09:30', end: '10:20' },
  { period: 4, start: '10:40', end: '11:30' },
  { period: 5, start: '11:30', end: '12:20' },
  { period: 6, start: '12:40', end: '13:30' },
  { period: 7, start: '13:30', end: '14:20' },
];

/** Breaks between periods (shown as `type: 'break'` rows). `afterPeriod` places them; the label follows
 *  Accept-Language, like any server text (prototype strings). */
export const BREAKS = [
  { afterPeriod: 3, label: { en: 'Break', fr: 'Récréation', ar: 'استراحة' }, start: '10:20', end: '10:40' },
  { afterPeriod: 5, label: { en: 'Lunch break', fr: 'Pause déjeuner', ar: 'استراحة الغداء' }, start: '12:20', end: '12:40' },
];

/** Default room per subject code (the class room otherwise). */
export const SUBJECT_ROOMS: Record<string, string> = {
  Ar: '105',
  En: '112',
  Fr: '110',
  Hi: '108',
  Bi: 'Lab 2',
  Ph: 'Lab 1',
  PE: 'Gym',
  En6: '112',
  Sc6: 'Lab 2',
  Art: 'Art room',
};

/** Weekday (1 = Mon … 5 = Fri) → subject code per period 1–7. */
export type WeekPattern = Record<1 | 2 | 3 | 4 | 5, string[]>;

// EB9 B is the prototype's; the other classes are ordered so no teacher is in two rooms at once
// (mocks/__tests__/seed.test.ts guards it).

export const CLASS_PATTERNS: Record<string, WeekPattern> = {
  'cls-eb9b': {
    1: ['Ar', 'M', 'En', 'Bi', 'Fr', 'Hi', 'PE'],
    // Tue–Fri: the prototype's AG_TT (student-app.html @985).
    2: ['Ph', 'M', 'Fr', 'Ar', 'En', 'Hi', 'Bi'],
    3: ['Fr', 'Ph', 'En', 'Bi', 'M', 'Hi', 'Ar'],
    4: ['Ar', 'En', 'M', 'Fr', 'Ph', 'Bi', 'PE'],
    5: ['Fr', 'M', 'Ar', 'Hi', 'En', 'Ph', 'Bi'],
  },
  'cls-eb9a': {
    1: ['Fr', 'Ar', 'Ph', 'M', 'En', 'Bi', 'Hi'],
    2: ['Ar', 'En', 'M', 'Fr', 'Hi', 'Ph', 'PE'],
    3: ['M', 'Fr', 'Hi', 'Ar', 'Bi', 'En', 'Ph'],
    4: ['Bi', 'Ph', 'Fr', 'En', 'M', 'Ar', 'Hi'],
    5: ['En', 'Ar', 'Bi', 'Ph', 'Fr', 'PE', 'M'],
  },
  'cls-s1b': {
    1: ['Ph', 'Ph', 'Fr', 'En', 'Bi', 'M', 'Ar'],
    2: ['M', 'Ar', 'Fr', 'En', 'Bi', 'Ph', 'Hi'],
    3: ['Fr', 'M', 'Ph', 'Ar', 'En', 'Hi', 'PE'],
    4: ['Ar', 'En', 'Bi', 'M', 'Fr', 'Ph', 'Hi'],
    5: ['En', 'Fr', 'Ar', 'M', 'Ph', 'Bi', 'PE'],
  },
  'cls-eb6a': {
    1: ['Ar6', 'M6', 'Fr6', 'En6', 'Sc6', 'Art', 'Fr6'],
    2: ['En6', 'Fr6', 'Ar6', 'Sc6', 'M6', 'M6', 'Art'],
    3: ['Fr6', 'Ar6', 'M6', 'En6', 'Ar6', 'Sc6', 'Fr6'],
    4: ['En6', 'M6', 'Ar6', 'Fr6', 'Sc6', 'Art', 'M6'],
    5: ['Sc6', 'En6', 'Fr6', 'M6', 'Ar6', 'Fr6', 'Art'],
  },
};

/** One-off online lessons (`timetable_changes`): classId → weekday → period → join URL.
 *  Monday P4 Life & Earth Sciences, as in the prototype (`online:true`). */
export const ONLINE_LESSONS: Record<string, Partial<Record<1 | 2 | 3 | 4 | 5, Record<number, string>>>> = {
  'cls-eb9b': { 1: { 4: 'https://meet.alarz.edu.lb/eb9b-bio' } },
};
