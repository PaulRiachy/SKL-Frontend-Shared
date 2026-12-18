// §6q Parent–teacher meetings (docs/reference/spec-parent-services.md #98–#100, spec-screens.md #44 #45). Parents only.
import type { IsoDate, IsoInstant, IsoTime, Uuid } from './common';

/** What the event offers; a booking is in_person or online. */
export type MeetingMode = 'in_person' | 'online' | 'both';
export type BookingMode = Exclude<MeetingMode, 'both'>;

export interface MeetingEvent {
  id: Uuid;
  /** Server label. */
  title: string;
  date: IsoDate;
  start: IsoTime;
  end: IsoTime;
  slotMinutes: number;
  /** Server label ("Main building"). */
  location?: string | null;
  mode: MeetingMode;
  isBookingOpen: boolean;
  /** The booking window. Omitted when the event has no limits. */
  bookingOpensAt?: IsoInstant | null;
  bookingClosesAt?: IsoInstant | null;
}

/** `clash`: the parent already has another meeting then, for any of their children (worked out by the server). */
export type SlotStatus = 'available' | 'taken' | 'clash' | 'mine';

export interface MeetingSlot {
  time: IsoTime;
  status: SlotStatus;
}

export interface CurrentBooking {
  bookingId: Uuid;
  slotTime: IsoTime;
}

export interface MeetingTeacher {
  teacherId: Uuid;
  name: string;
  subject: string;
  /** This child's booking with the teacher. */
  currentBooking?: CurrentBooking | null;
  slots: MeetingSlot[];
}

export interface MeetingBooking extends CurrentBooking {
  teacherId: Uuid;
  teacherName: string;
  subject?: string | null;
  studentId?: Uuid | null;
  slotEndTime?: IsoTime | null;
  mode?: BookingMode | null;
  status?: string | null;
}

export interface StudentMeetings {
  /** null = no meetings planned (assumed, ADR-035). */
  meetingEvent?: MeetingEvent | null;
  bookedCount: number;
  totalTeachers: number;
  myBookings: MeetingBooking[];
  teachers: MeetingTeacher[];
}

/** #99. With a booking for the same teacher and child, the server moves it. */
export interface BookMeetingRequest {
  meetingEventId: Uuid;
  teacherId: Uuid;
  studentId: Uuid;
  slotTime: IsoTime;
  /** Needed when the event offers both; it must be one the event allows. */
  mode?: BookingMode;
  /** At most 500 characters. */
  parentNote?: string;
}

export interface BookMeetingResponse {
  bookingId: Uuid;
  slotTime: IsoTime;
  slotEndTime: IsoTime;
  wasRescheduled: boolean;
  previousSlotTime?: IsoTime | null;
}
