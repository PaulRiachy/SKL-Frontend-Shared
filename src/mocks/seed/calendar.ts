// Calendar seed (spec #18): calendar_events, homework deadlines, exams, bookings and fee dues, flattened.
// The student rows are the prototype's `calEvents` (student-app.html @1644) mapped to spec types; times
// move out of the title into `start`. Parent rows follow the spec #07 example (meetingBooked, feeDue);
// teacher rows add invigilation. English titles only, like the other seeds.
import type { CalendarItemType } from '../../api/types/calendar';

export interface SeedCalendarItem {
  id: string;
  date: string;
  type: CalendarItemType;
  title: string;
  start?: string;
  end?: string;
  homeworkId?: string;
  bookingId?: string;
  /** Who sees it: the whole school, a class, one student (and their parents), or one user. */
  scope: { school: true } | { classId: string } | { studentId: string } | { userId: string };
}

export const CALENDAR_ITEMS: SeedCalendarItem[] = [
  // ---- EB9 B (Omar) and school-wide: the prototype's nine ----------------------------------------
  { id: 'cal-1', date: '2026-11-18', type: 'deadline', title: "Maths — Thales' theorem worksheet due", homeworkId: 'hw-412', scope: { classId: 'cls-eb9b' } },
  { id: 'cal-2', date: '2026-11-18', type: 'meeting', title: 'Parent–teacher meetings (EB9)', start: '15:00', end: '18:00', scope: { classId: 'cls-eb9b' } },
  { id: 'cal-3', date: '2026-11-20', type: 'event', title: 'Independence Day ceremony 🇱🇧', start: '08:00', scope: { school: true } },
  { id: 'cal-4', date: '2026-11-22', type: 'holiday', title: 'Independence Day 🇱🇧', scope: { school: true } },
  { id: 'cal-5', date: '2026-11-23', type: 'deadline', title: 'Maths — Factorisation problems due', homeworkId: 'hw-418', scope: { classId: 'cls-eb9b' } },
  { id: 'cal-6', date: '2026-11-26', type: 'exam', title: '1st term exams begin', scope: { school: true } },
  { id: 'cal-7', date: '2026-12-04', type: 'exam', title: '1st term exams end', scope: { school: true } },
  { id: 'cal-8', date: '2026-12-11', type: 'event', title: '1st term report cards', scope: { school: true } },
  { id: 'cal-9', date: '2026-12-23', type: 'holiday', title: 'Christmas & New Year break begins', scope: { school: true } },
  // ---- EB6 A (Maya) ------------------------------------------------------------------------------
  { id: 'cal-20', date: '2026-11-19', type: 'deadline', title: 'Science — Plant cell drawing due', homeworkId: 'hw-503', scope: { classId: 'cls-eb6a' } },
  // ---- Parents: booked meetings and fee dues (spec #07 example) ----------------------------------
  { id: 'cal-30', date: '2026-11-18', type: 'meetingBooked', title: 'Ms. Khoury · 15:20', start: '15:20', bookingId: 'bkg-401', scope: { studentId: 'stu-1041' } },
  { id: 'cal-31', date: '2026-11-30', type: 'feeDue', title: 'School bus — 1st term', scope: { studentId: 'stu-1041' } },
  { id: 'cal-32', date: '2026-11-30', type: 'feeDue', title: 'School bus — 1st term', scope: { studentId: 'stu-3188' } },
  // ---- Teacher (Ms. Khoury, u-301): invigilation and own bookings ---------------------------------
  { id: 'cal-40', date: '2026-11-27', type: 'invigilation', title: 'Invigilation — EB9 A, Room 204', start: '08:00', end: '10:00', scope: { userId: 'u-301' } },
  { id: 'cal-41', date: '2026-11-18', type: 'meetingBooked', title: 'Haddad family · 15:20', start: '15:20', bookingId: 'bkg-401', scope: { userId: 'u-301' } },
];
