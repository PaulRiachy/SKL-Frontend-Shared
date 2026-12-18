// §6q Parent–teacher meetings (docs/reference/spec-parent-services.md #98–#100, spec-screens.md #44 #45). Parents only.
import type { IsoDate, IsoTime, Uuid } from './common';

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
  isBookingOpen: boolean;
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
  /** Assumed (ADR-035), for the avatar colour. Not in the spec example. */
  subjectCode?: string | null;
  /** This child's booking with the teacher. */
  currentBooking?: CurrentBooking | null;
  slots: MeetingSlot[];
}

/** The spec names `myBookings[]` without its fields: this shape is assumed (ADR-035). */
export interface MeetingBooking extends CurrentBooking {
  teacherId: Uuid;
  teacherName: string;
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
}

export interface BookMeetingResponse {
  bookingId: Uuid;
  slotTime: IsoTime;
  slotEndTime: IsoTime;
  wasRescheduled: boolean;
  previousSlotTime?: IsoTime | null;
}
