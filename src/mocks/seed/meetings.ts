// Parent–teacher meetings (parent-app.html `bookings` / `slotTaken` @1610, extracted in C27): one event, Omar's booking
// with Ms. Khoury at 15:20 (spec #98 example, `bkg-401`).
import type { Locale } from '../../api/types/common';
import type { BookingMode, MeetingMode } from '../../api/types/meetings';

type Tr = Record<Locale, string>;

export interface SeedMeetingEvent {
  id: string;
  title: Tr;
  date: string;
  start: string;
  end: string;
  slotMinutes: number;
  location: Tr;
  mode: MeetingMode;
  isBookingOpen: boolean;
  bookingOpensAt: string;
  bookingClosesAt: string;
}

/** One booking per teacher and child. Both parents of the child see it. */
export interface SeedMeetingBooking {
  bookingId: string;
  eventId: string;
  teacherId: string;
  studentId: string;
  slotTime: string;
  mode?: BookingMode;
  parentNote?: string;
}

export const MEETING_EVENT: SeedMeetingEvent = {
  id: 'mtg-t1',
  title: {
    en: 'Term 1 Parent–Teacher Meetings',
    fr: 'Réunions parents–professeurs du 1er trimestre',
    ar: 'لقاءات الأهل والمعلمين للفصل الأول',
  },
  date: '2026-11-18',
  start: '15:00',
  end: '18:00',
  slotMinutes: 10,
  location: { en: 'Main building', fr: 'Bâtiment principal', ar: 'المبنى الرئيسي' },
  mode: 'both',
  isBookingOpen: true,
  // The window closes when the first slot starts (15:00 Beirut, UTC+2).
  bookingOpensAt: '2026-11-02T06:00:00Z',
  bookingClosesAt: '2026-11-18T13:00:00Z',
};

export const MEETING_BOOKINGS: SeedMeetingBooking[] = [
  { bookingId: 'bkg-401', eventId: 'mtg-t1', teacherId: 'u-301', studentId: 'stu-1041', slotTime: '15:20' },
];

/** Slots other families hold (the prototype's hash of the teacher's short name): about a third of them. */
export function takenByOthers(teacherName: string, slotIndex: number): boolean {
  let h = 0;
  for (const ch of teacherName) {
    h = (h * 31 + ch.charCodeAt(0)) % 97;
  }
  return (h + slotIndex * 5) % 3 === 0;
}
