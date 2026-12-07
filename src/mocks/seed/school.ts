// School, terms, subjects and classes (prototype-data.md: "today" is Mon 16 Nov 2026, 1st term 2026–2027).
import type { SeedClass, SeedSubject, SeedTerm } from './types';

export const SCHOOL = {
  name: 'Al-Arz School',
  nameAr: 'مدرسة الأرز',
  academicYear: '2026-2027',
  activeTermId: 'term-1',
  rankVisibleToStudents: false,
  privacyPolicy: 'https://alarz.edu.lb/privacy',
};

export const TERMS: SeedTerm[] = [
  {
    termId: 'term-1',
    number: 1,
    label: '1st term',
    startDate: '2026-09-14',
    endDate: '2026-12-18',
    gradesDueAt: '2026-12-04T13:00:00Z',
    reportCardReleaseAt: '2026-12-11',
    isLocked: false,
  },
  {
    termId: 'term-2',
    number: 2,
    label: '2nd term',
    startDate: '2027-01-05',
    endDate: '2027-03-26',
    gradesDueAt: '2027-03-19T13:00:00Z',
    reportCardReleaseAt: '2027-04-02',
    isLocked: false,
  },
  {
    termId: 'term-3',
    number: 3,
    label: '3rd term',
    startDate: '2027-04-12',
    endDate: '2027-06-11',
    gradesDueAt: '2027-06-04T13:00:00Z',
    reportCardReleaseAt: '2027-06-18',
    isLocked: false,
  },
];

/** Prototype SUBJ map. EB6 subjects reuse their base subject's colour. */
export const SUBJECTS: SeedSubject[] = [
  { code: 'M', name: 'Mathematics', color: '#0f9d8f' },
  { code: 'Ar', name: 'Arabic', color: '#7c3aed' },
  { code: 'Fr', name: 'French', color: '#2563eb' },
  { code: 'En', name: 'English', color: '#6366f1' },
  { code: 'Ph', name: 'Physics & Chemistry', color: '#0ea5e9' },
  { code: 'Bi', name: 'Life & Earth Sciences', color: '#ef4444' },
  { code: 'Hi', name: 'History, Geography & Civics', color: '#f59e0b' },
  { code: 'PE', name: 'Physical Education', color: '#10b981' },
  { code: 'M6', name: 'Mathematics', color: '#0f9d8f' },
  { code: 'Ar6', name: 'Arabic', color: '#7c3aed' },
  { code: 'Fr6', name: 'French', color: '#2563eb' },
  { code: 'En6', name: 'English', color: '#6366f1' },
  { code: 'Sc6', name: 'Sciences', color: '#ef4444' },
  { code: 'Art', name: 'Art', color: '#ec4899' },
];

export const CLASSES: SeedClass[] = [
  { id: 'cls-eb9b', name: 'EB9 B', grade: 'EB9', room: '204', homeroomTeacherId: 'u-301', studentsCount: 28 },
  { id: 'cls-eb9a', name: 'EB9 A', grade: 'EB9', room: '203', homeroomTeacherId: 'u-303', studentsCount: 26 },
  { id: 'cls-s1b', name: 'S1 B', grade: 'S1', room: '301', homeroomTeacherId: 'u-307', studentsCount: 24 },
  { id: 'cls-eb6a', name: 'EB6 A', grade: 'EB6', room: '112', homeroomTeacherId: 'u-311', studentsCount: 25 },
];
