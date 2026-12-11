// Notification rows (spec #21): one row per recipient, written when the push is sent.
// u-1041's rows are the student prototype's four (`notifs`), with the spec #05 example first. Unread
// counts match the seeded badges (STUDENT_BADGES / PARENT_BADGES / TEACHER_BADGES); the handlers keep the
// badge in step when rows are read. Times are relative to the mock clock (2026-11-16T07:41Z).
import type { NotificationTarget, NotificationType } from '../../api/types/notifications';

export interface SeedNotification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  text: string;
  studentId?: string;
  target: NotificationTarget;
  read: boolean;
  at: string;
}

export const NOTIFICATIONS: SeedNotification[] = [
  // ---- Omar (student u-1041): 2 unread ---------------------------------------------------------
  {
    id: 'ntf-1',
    userId: 'u-1041',
    type: 'grade',
    title: 'New grade posted',
    text: 'Mathematics · Quiz — Radicals · 18/20',
    studentId: 'stu-1041',
    target: { screen: 'Grades', params: null },
    read: false,
    at: '2026-11-16T07:21:00Z',
  },
  {
    id: 'ntf-2',
    userId: 'u-1041',
    type: 'homework',
    title: 'Homework missing',
    text: "History & Geography · Map exercise — Lebanon's regions · was due Tue 10 Nov",
    studentId: 'stu-1041',
    target: { screen: 'Homework', params: { homeworkId: 'hw-map-1' } },
    read: false,
    at: '2026-11-16T06:41:00Z',
  },
  {
    id: 'ntf-3',
    userId: 'u-1041',
    type: 'teacher',
    title: 'Ms. Khoury',
    text: 'Revision sheet posted for the 1st term exams',
    studentId: 'stu-1041',
    target: { screen: 'Materials', params: null },
    read: true,
    at: '2026-11-16T04:41:00Z',
  },
  {
    id: 'ntf-4',
    userId: 'u-1041',
    type: 'school',
    title: 'Al-Arz Administration',
    text: 'Independence Day ceremony — Friday 20 November 🇱🇧',
    target: { screen: 'Announcements', params: null },
    read: true,
    at: '2026-11-15T09:00:00Z',
  },
  {
    id: 'ntf-5',
    userId: 'u-1041',
    type: 'exam',
    title: 'Exam timetable published',
    text: '1st term exams start Thu 26 Nov',
    studentId: 'stu-1041',
    target: { screen: 'Exams', params: null },
    read: true,
    at: '2026-11-12T13:00:00Z',
  },

  // ---- Maya (student u-3188): 1 unread ---------------------------------------------------------
  {
    id: 'ntf-20',
    userId: 'u-3188',
    type: 'material',
    title: 'New material',
    text: 'Sciences · The water cycle — slides',
    studentId: 'stu-3188',
    target: { screen: 'Materials', params: null },
    read: false,
    at: '2026-11-16T06:30:00Z',
  },

  // ---- Fadi (parent u-201): stu-1041 3 unread, stu-3188 1 unread --------------------------------
  {
    id: 'ntf-40',
    userId: 'u-201',
    type: 'attendance',
    title: 'Checked in',
    text: 'Omar checked in at 07:41',
    studentId: 'stu-1041',
    target: { screen: 'Attendance', params: null },
    read: false,
    at: '2026-11-16T05:41:00Z',
  },
  {
    id: 'ntf-41',
    userId: 'u-201',
    type: 'grade',
    title: 'New grade posted',
    text: 'Mathematics · Quiz — Radicals · 18/20',
    studentId: 'stu-1041',
    target: { screen: 'Grades', params: null },
    read: false,
    at: '2026-11-16T07:00:00Z',
  },
  {
    id: 'ntf-42',
    userId: 'u-201',
    type: 'agenda',
    title: 'Agenda to sign',
    text: 'Fri 13 Nov is not signed yet',
    studentId: 'stu-1041',
    target: { screen: 'Agenda', params: null },
    read: false,
    at: '2026-11-15T16:00:00Z',
  },
  {
    id: 'ntf-43',
    userId: 'u-201',
    type: 'material',
    title: 'New material',
    text: 'Sciences · The water cycle — slides',
    studentId: 'stu-3188',
    target: { screen: 'Materials', params: null },
    read: false,
    at: '2026-11-16T06:30:00Z',
  },
  {
    id: 'ntf-44',
    userId: 'u-201',
    type: 'fee',
    title: 'Fee due soon',
    text: '2nd instalment · due 30 Nov',
    studentId: 'stu-1041',
    target: { screen: 'Fees', params: null },
    read: true,
    at: '2026-11-10T08:00:00Z',
  },

  // ---- Ms. Khoury (teacher u-301): 2 unread ----------------------------------------------------
  {
    id: 'ntf-60',
    userId: 'u-301',
    type: 'submission',
    title: 'New submissions',
    text: "EB9 B · Thales' theorem worksheet · 6 new",
    target: { screen: 'Homework', params: null },
    read: false,
    at: '2026-11-16T07:10:00Z',
  },
  {
    id: 'ntf-61',
    userId: 'u-301',
    type: 'message',
    title: 'Mr. Fadi Haddad',
    text: 'Thank you for the revision sheet.',
    target: { screen: 'Messages', params: null },
    read: false,
    at: '2026-11-16T06:50:00Z',
  },
];
