// Stored numbers for home, badges and preferences (spec-screens #04 #35 examples). The spec says home
// reads stored numbers (term-average table, one SQL round trip); module cards (C13+, C23, C29) replace
// these fixtures with values derived from their own seed (homework, agenda, materials…).
import type { ParentBadges, StudentBadges, TeacherBadges } from '../../api/types/config';
import type { ForChildItem, NeedsAttentionItem, RecentActivityItem, StudentHomeCard } from '../../api/types/home';
import type { Role } from '../../theme/roleThemes';
import type { NotifyPrefs } from './types';

export interface StudentStats {
  termAverage: number | null;
  homeworkDue: number;
  nextExam: { subject: string; date: string; start: string } | null;
  cards: StudentHomeCard[];
  attendancePct: number;
  attendanceToday: 'present' | 'absent' | 'late' | null;
  forChild: ForChildItem[];
  recentActivity: RecentActivityItem[];
  feesSummary: { totalDue: number; nextDueDate: string | null };
}

export const STUDENT_STATS: Record<string, StudentStats> = {
  'stu-1041': {
    termAverage: 15.6,
    homeworkDue: 2,
    nextExam: { subject: 'French', date: '2026-11-26', start: '08:00' },
    cards: [
      { type: 'newMaterials', count: 3 },
      { type: 'agenda', homeworkToDo: 2, lastUnsigned: '2026-11-13' },
      { type: 'attendance', rate: 97, late: 1, excused: 1 },
      { type: 'positiveNote', by: 'Mr. Nehme', text: 'Great teamwork and fair play in the basketball tournament.' },
    ],
    attendancePct: 97,
    attendanceToday: 'present',
    forChild: [
      { type: 'nextExam', title: 'French exam', detail: 'Thu 26 Nov · 08:00 · Hall A', date: '2026-11-26', count: null },
      { type: 'agendaUnsigned', title: 'Agenda to sign', detail: 'Fri 13 Nov', count: 1, date: null },
      { type: 'missingHomework', title: 'Missing homework', detail: "History, Geography & Civics · Map exercise — Lebanon's regions", count: 1, date: null },
      { type: 'classMaterials', title: 'New class materials', count: 3, detail: null, date: null },
      { type: 'permissionSlip', title: 'Permission slip to sign', detail: 'EB9 field trip — National Museum of Beirut · by Fri 4 Dec', count: 1, date: null },
      { type: 'meeting', title: 'Meeting booked · Ms. Khoury', detail: 'Wed 18 Nov · 15:20', date: '2026-11-18', count: null },
    ],
    recentActivity: [
      { type: 'checkIn', title: 'Checked in · 07:41', at: '2026-11-16T05:41:00Z' },
      { type: 'grade', title: 'Mathematics · Quiz — Radicals · 18/20', at: '2026-11-16T07:00:00Z' },
      { type: 'conduct', title: 'Positive note from Mr. Nehme', at: '2026-11-13T12:10:00Z' },
    ],
    feesSummary: { totalDue: 1770, nextDueDate: '2026-11-30' },
  },
  'stu-3188': {
    termAverage: 16.4,
    homeworkDue: 1,
    nextExam: { subject: 'Mathematics', date: '2026-11-30', start: '08:00' },
    cards: [
      { type: 'newMaterials', count: 1 },
      { type: 'agenda', homeworkToDo: 1, lastUnsigned: '2026-11-13' },
      { type: 'attendance', rate: 97, late: 0, excused: 1 },
      { type: 'positiveNote', by: 'Ms. Abi Nader', text: 'Lovely reading aloud in French today.' },
    ],
    attendancePct: 97,
    attendanceToday: 'present',
    forChild: [
      { type: 'nextExam', title: 'Mathematics exam', detail: 'Mon 30 Nov · 08:00 · Room 12', date: '2026-11-30', count: null },
      { type: 'agendaUnsigned', title: 'Agenda to sign', detail: 'Thu 12 Nov, Fri 13 Nov', count: 2, date: null },
      { type: 'classMaterials', title: 'New class materials', count: 1, detail: null, date: null },
      { type: 'permissionSlip', title: 'Permission slip to sign', detail: 'EB6 visit — Jeita Grotto · by Fri 4 Dec', count: 1, date: null },
      // Not booked yet: 15:20 that day is Omar's meeting (calendar cal-30).
      { type: 'meeting', title: 'Book parent–teacher meetings', detail: 'Wed 18 Nov · 15:00–18:00', date: '2026-11-18', count: null },
    ],
    recentActivity: [
      { type: 'checkIn', title: 'Checked in · 07:38', at: '2026-11-16T05:38:00Z' },
      { type: 'conduct', title: 'Detention on Friday 20 November', at: '2026-11-13T12:30:00Z' },
      { type: 'agendaSigned', title: 'Agenda signed · Wed 11 Nov', at: '2026-11-11T18:00:00Z' },
      { type: 'grade', title: 'Mathematics · Test — Decimals · 34/40', at: '2026-11-10T10:15:00Z' },
    ],
    feesSummary: { totalDue: 1160, nextDueDate: '2026-11-30' },
  },
};

export const STUDENT_BADGES: Record<string, StudentBadges> = {
  // agenda: counted from the unsigned days since C25.
  // messages: derived from the conversations' unread counts since C20 (1 = Ms. Khoury's last message).
  'u-1041': { agenda: 1, notifications: 2, messages: 1 },
  'u-3188': { agenda: 2, notifications: 1, messages: 0 },
};

/** Per parent, per child. Only `notifications`, `newMaterials` and `pendingSlips` are read from here: the others are
 *  counted from their module's data on each request (handlers/config.ts `parentBadgesOf`, C24). */
export const PARENT_BADGES: Record<string, Record<string, ParentBadges>> = {
  'u-201': {
    'stu-1041': {
      notifications: 3,
      messages: 2,
      agendaUnsigned: 1,
      missingHomework: 1,
      newMaterials: 3,
      pendingSlips: 1,
      unackedReportCards: 1,
      unackedConductNotes: 2,
    },
    'stu-3188': {
      notifications: 1,
      messages: 1,
      agendaUnsigned: 2,
      missingHomework: 0,
      newMaterials: 1,
      pendingSlips: 1,
      unackedReportCards: 1,
      unackedConductNotes: 1, // the detention (seed/conduct.ts cn-812)
    },
  },
};

export const TEACHER_BADGES: Record<string, TeacherBadges> = {
  'u-301': { notifications: 2, messages: 2, reportCardsPending: 3, agendaUnsigned: 7, lessonLogMissing: 1, toGrade: 28 },
};

export interface TeacherStats {
  toGrade: number;
  newMessages: number;
  /** Today's slots: classId → period and time (prototype `classes` / teachWeek Mon). */
  today: { classId: string; period: string; time: string; attendanceSubmitted: boolean }[];
  needsAttention: NeedsAttentionItem[];
}

export const TEACHER_STATS: Record<string, TeacherStats> = {
  'u-301': {
    toGrade: 28,
    newMessages: 2,
    today: [
      { classId: 'cls-eb9b', period: 'P2', time: '08:40', attendanceSubmitted: false },
      { classId: 'cls-eb9a', period: 'P4', time: '10:40', attendanceSubmitted: false },
      { classId: 'cls-s1b', period: 'P6', time: '12:40', attendanceSubmitted: false },
    ],
    needsAttention: [
      { type: 'lessonLogMissing', title: 'Lesson log missing · EB9 B P2', classId: 'cls-eb9b' },
      { type: 'agendaUnsigned', title: 'Agenda not signed by 7 parents · EB9 B', classId: 'cls-eb9b' },
      { type: 'toGrade', title: '28 submissions to grade · EB9 B', classId: 'cls-eb9b' },
    ],
  },
};

/** Spec #13 key sets: a key outside the role's set gets 400. */
export const NOTIFY_KEYS: Record<Role, readonly string[]> = {
  student: ['push', 'email', 'grades', 'homework', 'announcements', 'messages'],
  parent: ['push', 'email', 'attendance', 'grades', 'fees', 'announcements', 'messages'],
  teacher: ['push', 'email', 'messages', 'submissions', 'announcements'],
};

/** Union of the key sets of every role the account has (a teacher who is also a parent). */
export function notifyKeysFor(roles: readonly Role[]): string[] {
  return [...new Set(roles.flatMap(r => NOTIFY_KEYS[r]))];
}

export function defaultPrefs(roles: readonly Role[]): NotifyPrefs {
  return Object.fromEntries(notifyKeysFor(roles).map(k => [k, k !== 'email'])) as NotifyPrefs;
}
