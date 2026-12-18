// §6q Parent–teacher meetings handlers (spec-parent-services.md #98–#100, spec-screens #44 #45). Parents only. One booking
// per teacher and child: booking again moves it. A slot clashes when any of the parent's children has another meeting then.
// 409: slot taken or clash, booking closed, event started.
import { endpoints } from '../../api/endpoints';
import { problem, registerMockHandler } from '../../api/transport/mockRegistry';
import type { BookMeetingResponse, MeetingTeacher, SlotStatus, StudentMeetings } from '../../api/types/meetings';
import type { CalendarItem } from '../../api/types/calendar';
import { beirutDay, formatTime } from '../../utils/dates';
import { withCaller } from '../auth';
import { mockClock } from '../clock';
import { db, find, nextId } from '../db';
import { isEmpty } from '../scenarios';
import { takenByOthers, type SeedMeetingBooking } from '../seed/meetings';
import type { SeedStudent, SeedUser } from '../seed/types';
import { accessStudent, localeOf, staffShortName } from './access';

const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
const clock = (total: number) => `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;

function slotTimes(): string[] {
  const { start, end, slotMinutes } = db.meetingEvent;
  const times: string[] = [];
  for (let m = minutes(start); m + slotMinutes <= minutes(end); m += slotMinutes) {
    times.push(clock(m));
  }
  return times;
}

/** "2026-11-18 15:00" in Beirut against now: both are local wall-clock strings, so they compare as text. */
function isPast(time: string): boolean {
  const now = mockClock.now();
  return `${beirutDay(now)} ${formatTime(now)}` >= `${db.meetingEvent.date} ${time}`;
}
const hasStarted = () => isPast(db.meetingEvent.start);

const bookingsOf = (studentId: string) =>
  db.meetingBookings.filter(b => b.studentId === studentId).sort((a, b) => a.slotTime.localeCompare(b.slotTime));

const isLinked = (user: SeedUser, studentId: string) => find.childrenOf(user.id).some(l => l.studentId === studentId);

function slotStatus(user: SeedUser, student: SeedStudent, teacherId: string, time: string, index: number): SlotStatus {
  const own = (b: SeedMeetingBooking) => b.studentId === student.id && b.teacherId === teacherId;
  const atTime = db.meetingBookings.filter(b => b.slotTime === time);
  if (atTime.some(own)) {
    return 'mine';
  }
  if (atTime.some(b => isLinked(user, b.studentId))) {
    return 'clash';
  }
  return atTime.some(b => b.teacherId === teacherId) || takenByOthers(staffShortName(teacherId), index) ? 'taken' : 'available';
}

/** The "meeting" row of the parent Home: the child's first booking until the event ends, else a reminder to book while that is possible. */
export function meetingHomeRow(studentId: string, shortDay: (date: string) => string) {
  const { date, start, end, isBookingOpen } = db.meetingEvent;
  const [first] = bookingsOf(studentId);
  if (isPast(end) || (!first && (!isBookingOpen || hasStarted()))) {
    return null;
  }
  return {
    title: first ? `Meeting booked · ${staffShortName(first.teacherId)}` : 'Book parent–teacher meetings',
    detail: `${shortDay(date)} · ${first ? first.slotTime : `${start}–${end}`}`,
    date,
  };
}

/** `meetingBooked` calendar rows: a child's (parents) or a teacher's own. */
export function meetingCalendarRows(by: { student: SeedStudent } | { teacherId: string }): CalendarItem[] {
  const student = 'student' in by ? by.student : undefined;
  const rows = db.meetingBookings.filter(b => ('student' in by ? b.studentId === by.student.id : b.teacherId === by.teacherId));
  return rows.map(b => {
    const family = find.student(b.studentId)?.fullName.split(' ').slice(1).join(' ') ?? '';
    return {
      date: db.meetingEvent.date,
      type: 'meetingBooked',
      title: `${student ? staffShortName(b.teacherId) : `${family} family`} · ${b.slotTime}`,
      start: b.slotTime,
      end: null,
      homeworkId: null,
      bookingId: b.bookingId,
      studentId: student?.id ?? null,
      studentFirstName: student?.firstName ?? null,
    };
  });
}

export function registerMeetingsHandlers(): void {
  registerMockHandler(endpoints.meetings.forStudent, req =>
    withCaller<StudentMeetings>(req, user => {
      if (!user.roles.includes('parent')) {
        return problem(403, 'FORBIDDEN', 'Parents only');
      }
      const access = accessStudent(user, String(req.path.studentId ?? ''));
      if (!access.ok) {
        return access.error;
      }
      if (isEmpty(req)) {
        return { body: { meetingEvent: null, bookedCount: 0, totalTeachers: 0, myBookings: [], teachers: [] } };
      }
      const { student } = access;
      const locale = localeOf(req.headers);
      const event = db.meetingEvent;
      const times = slotTimes();
      const bookings = bookingsOf(student.id);
      const teachers = db.teachingAssignments
        .filter(a => a.classId === student.classId)
        .map((a): MeetingTeacher => {
          const booking = bookings.find(b => b.teacherId === a.teacherId);
          return {
            teacherId: a.teacherId,
            name: staffShortName(a.teacherId),
            subject: find.subject(a.subjectCode)?.name ?? a.subjectCode,
            currentBooking: booking ? { bookingId: booking.bookingId, slotTime: booking.slotTime } : null,
            slots: times.map((time, i) => ({ time, status: slotStatus(user, student, a.teacherId, time, i) })),
          };
        });
      return {
        body: {
          meetingEvent: { ...event, title: event.title[locale], location: event.location[locale], isBookingOpen: event.isBookingOpen && !hasStarted() },
          bookedCount: bookings.length,
          totalTeachers: teachers.length,
          myBookings: bookings.map(b => ({
            bookingId: b.bookingId,
            slotTime: b.slotTime,
            teacherId: b.teacherId,
            teacherName: staffShortName(b.teacherId),
            studentId: b.studentId,
            slotEndTime: clock(minutes(b.slotTime) + event.slotMinutes),
            mode: b.mode ?? (event.mode === 'online' ? 'online' : 'in_person'),
            status: 'booked',
          })),
          teachers,
        },
      };
    }),
  );

  registerMockHandler(
    endpoints.meetings.book,
    req =>
      withCaller<BookMeetingResponse>(req, user => {
        if (!user.roles.includes('parent')) {
          return problem(403, 'FORBIDDEN', 'Parents only');
        }
        const { meetingEventId, teacherId, studentId, slotTime, mode, parentNote } = req.body ?? {};
        const access = accessStudent(user, studentId);
        if (!access.ok) {
          return access.error;
        }
        const { student } = access;
        if (meetingEventId !== db.meetingEvent.id) {
          return problem(404, 'NOT_FOUND', 'Unknown meeting event');
        }
        const index = slotTimes().indexOf(String(slotTime));
        if (!teacherId || !db.teachingAssignments.some(a => a.classId === student.classId && a.teacherId === teacherId)) {
          return problem(400, 'INVALID_FIELDS', 'teacherId must be one of the child’s teachers');
        }
        if (!slotTime || index < 0) {
          return problem(400, 'INVALID_FIELDS', 'slotTime must be one of the event’s slots');
        }
        if (parentNote != null && String(parentNote).length > 500) {
          return problem(400, 'INVALID_FIELDS', 'parentNote must not exceed 500 characters', { parentNote: ['Too long'] });
        }
        if (mode != null && mode !== 'in_person' && mode !== 'online') {
          return problem(400, 'INVALID_FIELDS', 'mode must be in_person or online', { mode: ['Unknown mode'] });
        }
        if (mode != null && db.meetingEvent.mode !== 'both' && db.meetingEvent.mode !== mode) {
          return problem(400, 'INVALID_FIELDS', `This meeting event only supports '${db.meetingEvent.mode}' bookings.`, { mode: ['Not offered'] });
        }
        if (!db.meetingEvent.isBookingOpen || hasStarted()) {
          return problem(409, 'BOOKING_CLOSED', 'Booking is closed');
        }
        const status = slotStatus(user, student, teacherId, slotTime, index);
        if (status === 'taken' || status === 'clash') {
          return problem(409, 'SLOT_TAKEN_OR_CLASH', 'This slot is taken or clashes with another meeting');
        }
        const slotEndTime = clock(minutes(slotTime) + db.meetingEvent.slotMinutes);
        const current = db.meetingBookings.find(b => b.studentId === student.id && b.teacherId === teacherId);
        if (current) {
          const previousSlotTime = current.slotTime;
          const wasRescheduled = previousSlotTime !== slotTime;
          current.slotTime = slotTime;
          if (mode) {
            current.mode = mode;
          }
          return {
            status: 201,
            body: { bookingId: current.bookingId, slotTime, slotEndTime, wasRescheduled, ...(wasRescheduled ? { previousSlotTime } : {}) },
          };
        }
        const bookingId = nextId('bkg');
        db.meetingBookings.push({ bookingId, eventId: db.meetingEvent.id, teacherId, studentId: student.id, slotTime, ...(mode ? { mode } : {}), ...(parentNote ? { parentNote: String(parentNote) } : {}) });
        return { status: 201, body: { bookingId, slotTime, slotEndTime, wasRescheduled: false } };
      }),
    { onErrorScenario: () => problem(409, 'SLOT_TAKEN_OR_CLASH', 'This slot is taken or clashes with another meeting') },
  );

  registerMockHandler(
    endpoints.meetings.cancel,
    req =>
      withCaller<void>(req, user => {
        if (!user.roles.includes('parent')) {
          return problem(403, 'FORBIDDEN', 'Parents only');
        }
        const booking = db.meetingBookings.find(b => b.bookingId === String(req.path.bookingId ?? ''));
        if (!booking || !isLinked(user, booking.studentId)) {
          return problem(404, 'NOT_FOUND', 'Unknown booking');
        }
        if (hasStarted()) {
          return problem(409, 'EVENT_STARTED', 'The meetings have started');
        }
        db.meetingBookings = db.meetingBookings.filter(b => b !== booking);
        return { status: 204, body: undefined };
      }),
    { onErrorScenario: () => problem(409, 'EVENT_STARTED', 'The meetings have started') },
  );
}
