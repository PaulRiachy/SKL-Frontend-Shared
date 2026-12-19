// §6d Calendar (docs/reference/spec-timetable-calendar.md #18, spec-screens.md #07).
// One list built from homework, exams, calendar_events, bookings and fees; one request per month.
import type { IsoDate, IsoTime, Uuid } from './common';

export interface CalendarQuery {
  /** First day of the range (inclusive). */
  from: IsoDate;
  /** Last day of the range (inclusive). */
  to: IsoDate;
  /** S pass their own; P pass a child (without it: all children); T omit it. */
  studentId?: Uuid;
}

/** What the backend sends in `type` (GetCalendarQuery). `normalizeCalendarItem` turns it into a `CalendarItemType`. */
export type CalendarWireType = 'event' | 'homework' | 'exam' | 'invigilation' | 'booking' | 'fee' | 'permission_slip';

export type CalendarItemType =
  | 'deadline'
  | 'exam'
  | 'event'
  | 'meeting'
  | 'meetingBooked'
  | 'holiday'
  | 'feeDue'
  | 'invigilation';

/** Server category of an event (APIs_INFO Calendar.md). Shown as a label; the colour follows `type`. */
export type CalendarCategory = 'holiday' | 'exam' | 'meeting' | 'event' | 'deadline' | 'trip';

export interface CalendarItem {
  /** First day. */
  date: IsoDate;
  /** Last day of a multi-day event (inclusive). Left out for a single day. */
  endDate?: IsoDate | null;
  type: CalendarItemType;
  category?: CalendarCategory | string | null;
  title: string;
  location?: string | null;
  description?: string | null;
  eventId?: Uuid | null;
  permissionSlipId?: Uuid | null;
  /** Teachers: the invigilation duty. */
  dutyId?: Uuid | null;
  start?: IsoTime | null;
  end?: IsoTime | null;
  /** Deadlines. */
  homeworkId?: Uuid | null;
  /** Booked meetings. */
  bookingId?: Uuid | null;
  /** Parents without studentId: whose item it is. */
  studentId?: Uuid | null;
  studentFirstName?: string | null;
}

export interface CalendarRange {
  items: CalendarItem[];
}

/** What GET /calendar answers: `type` is the backend's name (or ours, from the mocks). `normalizeCalendarRange` makes it a `CalendarRange`. */
export interface CalendarWireItem extends Omit<CalendarItem, 'type'> {
  type: CalendarItemType | CalendarWireType;
}

export interface CalendarWireRange {
  items: CalendarWireItem[];
}
