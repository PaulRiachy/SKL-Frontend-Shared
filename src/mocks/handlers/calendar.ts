// §6d Calendar handler (spec-timetable-calendar.md #18, spec-screens #07). One list per range, sorted by
// date then start. S → own class + school; P → a child (or all children without studentId, tagged with
// studentId/studentFirstName; school-wide rows once) plus booked meetings and fee dues; T → school events, invigilation and own
// bookings. 400 for a bad range, 403 NOT_LINKED for a child that isn't theirs.
import { endpoints } from '../../api/endpoints';
import { problem, registerMockHandler } from '../../api/transport/mockRegistry';
import type { CalendarItem, CalendarRange } from '../../api/types/calendar';
import { withCaller } from '../auth';
import { db, find } from '../db';
import { isEmpty } from '../scenarios';
import { CALENDAR_ITEMS, type SeedCalendarItem } from '../seed/calendar';
import type { SeedStudent } from '../seed/types';
import { accessStudent, localeOf } from './access';
import { meetingCalendarRows } from './meetings';

/** A month and a bit: the app asks for one month at a time. */
export const MAX_RANGE_DAYS = 62;

function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const d = new Date(`${value}T12:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / 86_400_000);
}

function seesForStudent(item: SeedCalendarItem, student: SeedStudent): boolean {
  const s = item.scope;
  return (
    ('school' in s && s.school) ||
    ('classId' in s && s.classId === student.classId) ||
    ('studentId' in s && s.studentId === student.id)
  );
}

function toItem(item: SeedCalendarItem, student?: SeedStudent): CalendarItem {
  const rest: CalendarItem = {
    date: item.date,
    ...(item.endDate ? { endDate: item.endDate } : {}),
    ...(item.category ? { category: item.category } : {}),
    ...(item.location ? { location: item.location } : {}),
    type: item.type,
    title: item.title,
    start: item.start ?? null,
    end: item.end ?? null,
    homeworkId: item.homeworkId ?? null,
    bookingId: item.bookingId ?? null,
    studentId: null,
    studentFirstName: null,
  };
  return student ? { ...rest, studentId: student.id, studentFirstName: student.firstName } : rest;
}

function byDateThenStart(a: CalendarItem, b: CalendarItem): number {
  return a.date.localeCompare(b.date) || (a.start ?? '').localeCompare(b.start ?? '');
}

export function registerCalendarHandlers(): void {
  registerMockHandler(endpoints.calendar.range, req =>
    withCaller<CalendarRange>(req, user => {
      const from = String(req.query.from ?? '');
      const to = String(req.query.to ?? '');
      const fieldErrors: Record<string, string[]> = {};
      if (!isIsoDate(from)) {
        fieldErrors.from = ['Must be a date (YYYY-MM-DD).'];
      }
      if (!isIsoDate(to)) {
        fieldErrors.to = ['Must be a date (YYYY-MM-DD).'];
      }
      if (!Object.keys(fieldErrors).length) {
        const span = daysBetween(from, to);
        if (span < 0) {
          fieldErrors.to = ['Must be on or after from.'];
        } else if (span > MAX_RANGE_DAYS) {
          fieldErrors.to = [`The range may span at most ${MAX_RANGE_DAYS} days.`];
        }
      }
      if (Object.keys(fieldErrors).length) {
        return problem(400, 'INVALID_FIELDS', 'Bad date range', fieldErrors);
      }

      const studentId = req.query.studentId ? String(req.query.studentId) : undefined;
      const inRange = (i: SeedCalendarItem) => i.date <= to && (i.endDate ?? i.date) >= from;
      let items: CalendarItem[];
      // Fee dues come from the unpaid fees, so paying one clears its day (C26).
      const locale = localeOf(req.headers);
      const feeDues = (child: SeedStudent): CalendarItem[] =>
        db.fees
          .filter(f => f.studentId === child.id && f.status === 'unpaid' && f.dueDate >= from && f.dueDate <= to)
          .map(f => toItem({ id: f.feeId, date: f.dueDate, type: 'feeDue', title: f.title[locale], scope: { studentId: child.id } }, child));

      // Booked meetings come from the bookings, so booking, moving and cancelling show here (C27).
      const meetings = (by: Parameters<typeof meetingCalendarRows>[0]) =>
        meetingCalendarRows(by).filter(i => i.date >= from && i.date <= to);

      if (user.roles.includes('teacher') && !studentId) {
        items = [...meetings({ teacherId: user.id }), ...CALENDAR_ITEMS.filter(
          i => inRange(i) && (('school' in i.scope && i.scope.school) || ('userId' in i.scope && i.scope.userId === user.id)),
        ).map(i => toItem(i))];
      } else if (user.roles.includes('parent') && !studentId) {
        // All linked children. Rows that belong to a child are tagged with it; school-wide rows come once,
        // untagged (the screen would otherwise show "Independence Day" once per child).
        const children = find
          .childrenOf(user.id)
          .map(l => find.student(l.studentId))
          .filter((s): s is SeedStudent => !!s);
        const schoolWide = CALENDAR_ITEMS.filter(i => inRange(i) && 'school' in i.scope).map(i => toItem(i));
        const perChild = children.flatMap(child =>
          CALENDAR_ITEMS.filter(i => inRange(i) && !('school' in i.scope) && seesForStudent(i, child)).map(i =>
            toItem(i, child),
          ),
        );
        items = [...schoolWide, ...perChild, ...children.flatMap(feeDues), ...children.flatMap(student => meetings({ student }))];
      } else {
        const access = accessStudent(user, studentId);
        if (!access.ok) {
          return studentId ? access.error : problem(400, 'INVALID_FIELDS', 'studentId is required');
        }
        // Parents always get the child on rows that belong to a child (spec #07 example: meetingBooked
        // carries studentFirstName with studentId=stu-1041); students don't need it.
        const asParent = user.roles.includes('parent');
        items = CALENDAR_ITEMS.filter(i => inRange(i) && seesForStudent(i, access.student)).map(i =>
          toItem(i, asParent && !('school' in i.scope) ? access.student : undefined),
        );
        if (asParent) {
          items.push(...feeDues(access.student), ...meetings({ student: access.student }));
        }
      }

      return { body: { items: isEmpty(req) ? [] : items.sort(byDateThenStart) } };
    }),
  );
}
