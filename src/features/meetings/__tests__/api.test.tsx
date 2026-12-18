// C27: §6q parent–teacher meetings against the mock backend (spec #98–#100, spec-screens #44 #45).
import { act } from 'react-test-renderer';
import { api } from '../../../api/client';
import { endpoints } from '../../../api/endpoints';
import { qk } from '../../../api/queryKeys';
import { mockClock } from '../../../mocks/clock';
import { db } from '../../../mocks/db';
import { DEMO_LOGINS } from '../../../mocks/seed/people';
import { setMockScenario } from '../../../mocks/scenarios';
import { renderHook, setupMockBackend, signInAs, waitFor } from '../../../mocks/__testutils__/mockApi';
import { useBookMeeting, useCancelMeeting, useStudentMeetings } from '../api';

setupMockBackend();

const OMAR = 'stu-1041';
const MAYA = 'stu-3188';
const list = (studentId = OMAR) => api.call(endpoints.meetings.forStudent, { path: { studentId } });
const book = (teacherId: string, slotTime: string, studentId = OMAR, meetingEventId = 'mtg-t1') =>
  api.call(endpoints.meetings.book, { body: { meetingEventId, teacherId, studentId, slotTime } });
const cancel = (bookingId: string) => api.call(endpoints.meetings.cancel, { path: { bookingId } });
const slot = async (teacherId: string, time: string, studentId = OMAR) =>
  (await list(studentId)).teachers.find(t => t.teacherId === teacherId)?.slots.find(s => s.time === time)?.status;
const homeRow = async (studentId: string) =>
  (await api.call(endpoints.home.student, { path: { studentId } })).forChild?.find(i => i.type === 'meeting');
const booked = async (studentId?: string) =>
  (await api.call(endpoints.calendar.range, { query: { from: '2026-11-01', to: '2026-11-30', studentId } })).items
    .filter(i => i.type === 'meetingBooked')
    .map(i => i.title);

describe('useStudentMeetings', () => {
  it('the event, the class teachers and 18 ten-minute slots each', async () => {
    await signInAs(DEMO_LOGINS.parent);
    const h = await renderHook(() => useStudentMeetings(OMAR, 'en'));
    await waitFor(() => expect(h.current().isSuccess).toBe(true));
    const data = h.current().data!;
    expect(data.meetingEvent).toEqual({
      id: 'mtg-t1',
      title: 'Term 1 Parent–Teacher Meetings',
      date: '2026-11-18',
      start: '15:00',
      end: '18:00',
      slotMinutes: 10,
      location: 'Main building',
      mode: 'both',
      isBookingOpen: true,
      bookingOpensAt: '2026-11-02T06:00:00Z',
      bookingClosesAt: '2026-11-18T13:00:00Z',
    });
    expect(data).toMatchObject({ bookedCount: 1, totalTeachers: 8 });
    expect(data.myBookings).toEqual([
      {
        bookingId: 'bkg-401',
        slotTime: '15:20',
        slotEndTime: '15:30',
        teacherId: 'u-301',
        teacherName: 'Ms. Khoury',
        studentId: OMAR,
        mode: 'in_person',
        status: 'booked',
      },
    ]);
    expect(data.teachers[0]).toMatchObject({ teacherId: 'u-301', name: 'Ms. Khoury', subject: 'Mathematics', currentBooking: { bookingId: 'bkg-401', slotTime: '15:20' } });
    expect(data.teachers[1].currentBooking).toBeNull();
    expect(data.teachers[0].slots).toHaveLength(18);
    expect(data.teachers[0].slots[17].time).toBe('17:50');
    expect(data.teachers[0].slots.map(s => s.status)).toEqual(expect.arrayContaining(['available', 'taken', 'mine']));
  });

  it("clashes count across the parent's children", async () => {
    await signInAs(DEMO_LOGINS.parent);
    expect(await slot('u-301', '15:20')).toBe('mine');
    expect(await slot('u-302', '15:20')).toBe('clash');
    expect(await slot('u-309', '15:20', MAYA)).toBe('clash');
  });

  it('parents only, their own children only; empty scenario has no event', async () => {
    await signInAs(DEMO_LOGINS.student);
    await expect(list()).rejects.toMatchObject({ status: 403 });
    await signInAs(DEMO_LOGINS.parent);
    await expect(list('stu-9999')).rejects.toMatchObject({ status: 403, code: 'NOT_LINKED' });
    setMockScenario('empty');
    expect(await list()).toEqual({ meetingEvent: null, bookedCount: 0, totalTeachers: 0, myBookings: [], teachers: [] });
  });
});

const free = async (teacherId: string, studentId = OMAR) =>
  (await list(studentId)).teachers.find(t => t.teacherId === teacherId)!.slots.filter(s => s.status === 'available').map(s => s.time);

describe('meetings.book and meetings.cancel', () => {
  it('moves the booking with the same teacher; Calendar and Home follow', async () => {
    await signInAs(DEMO_LOGINS.parent);
    const [time] = await free('u-301');
    expect(await book('u-301', time)).toEqual({
      bookingId: 'bkg-401',
      slotTime: time,
      slotEndTime: expect.stringMatching(/^1[5-8]:\d0$/),
      wasRescheduled: true,
      previousSlotTime: '15:20',
    });
    expect((await list()).bookedCount).toBe(1);
    expect(await booked(OMAR)).toEqual([`Ms. Khoury · ${time}`]);
    expect(await homeRow(OMAR)).toMatchObject({ title: 'Meeting booked · Ms. Khoury', detail: `Wed 18 Nov · ${time}` });
    // The same slot again (a lost answer, retried) changes nothing.
    expect(await book('u-301', time)).toMatchObject({ bookingId: 'bkg-401', wasRescheduled: false });
  });

  it("a new booking for Maya shows on her Home and blocks Omar's time", async () => {
    await signInAs(DEMO_LOGINS.parent);
    expect(await homeRow(MAYA)).toMatchObject({ title: 'Book parent–teacher meetings', detail: 'Wed 18 Nov · 15:00–18:00' });
    const [time] = await free('u-309', MAYA);
    expect(await book('u-309', time, MAYA)).toMatchObject({ wasRescheduled: false });
    expect(await homeRow(MAYA)).toMatchObject({ title: 'Meeting booked · Ms. Nassif' });
    expect(await slot('u-303', time)).toBe('clash');
    expect(await booked()).toHaveLength(2);
  });

  it('cancels: the slot is free again, also on the teacher calendar', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    expect(await booked()).toEqual(['Haddad family · 15:20']);
    await signInAs(DEMO_LOGINS.parent);
    await cancel('bkg-401');
    expect(await list()).toMatchObject({ bookedCount: 0, myBookings: [] });
    expect(await homeRow(OMAR)).toMatchObject({ title: 'Book parent–teacher meetings' });
    await expect(cancel('bkg-401')).rejects.toMatchObject({ status: 404 });
    await signInAs(DEMO_LOGINS.teacher);
    expect(await booked()).toEqual([]);
  });

  it('409 taken, clash, closed and started; 400 and 403', async () => {
    await signInAs(DEMO_LOGINS.parent);
    const taken = (await list()).teachers[0].slots.find(s => s.status === 'taken')!.time;
    await expect(book('u-301', taken)).rejects.toMatchObject({ status: 409, code: 'SLOT_TAKEN_OR_CLASH' });
    await expect(book('u-302', '15:20')).rejects.toMatchObject({ status: 409, code: 'SLOT_TAKEN_OR_CLASH' });
    await expect(book('u-302', '15:05')).rejects.toMatchObject({ status: 400 });
    await expect(book('u-309', '15:00')).rejects.toMatchObject({ status: 400 }); // Maya's teacher
    await expect(book('u-302', '15:00', 'stu-9999')).rejects.toMatchObject({ status: 403 });
    const [time] = await free('u-302');
    db.meetingEvent.isBookingOpen = false;
    await expect(book('u-302', time)).rejects.toMatchObject({ status: 409, code: 'BOOKING_CLOSED' });
    expect((await list()).meetingEvent?.isBookingOpen).toBe(false);
    db.meetingEvent.isBookingOpen = true;
    mockClock.set('2026-11-18T12:59:00Z'); // 14:59 in Beirut
    await signInAs(DEMO_LOGINS.parent);
    expect((await list()).meetingEvent?.isBookingOpen).toBe(true);
    mockClock.set('2026-11-18T13:00:00Z');
    await signInAs(DEMO_LOGINS.parent);
    expect((await list()).meetingEvent?.isBookingOpen).toBe(false);
    await expect(cancel('bkg-401')).rejects.toMatchObject({ status: 409, code: 'EVENT_STARTED' });
    // Home keeps the booking until the event is over.
    expect(await homeRow(OMAR)).toBeDefined();
    expect(await homeRow(MAYA)).toBeUndefined();
    mockClock.set('2026-11-18T16:00:00Z'); // 18:00 in Beirut
    await signInAs(DEMO_LOGINS.parent);
    expect(await homeRow(OMAR)).toBeUndefined();
  });

  it("the hooks refresh every child's meetings and the calendar, also after a 409", async () => {
    await signInAs(DEMO_LOGINS.parent);
    const onError = jest.fn();
    const h = await renderHook(() => ({ book: useBookMeeting({ onError }), cancel: useCancelMeeting() }));
    const invalidate = jest.spyOn(h.client, 'invalidateQueries');
    await act(async () => {
      await h.current().cancel.mutateAsync('bkg-401');
    });
    for (const queryKey of [qk.meetings.all, qk.calendar.all, qk.home.all]) {
      expect(invalidate).toHaveBeenCalledWith({ queryKey });
    }
    invalidate.mockClear();
    const taken = (await list()).teachers[0].slots.find(s => s.status === 'taken')!.time;
    await act(async () => {
      await h
        .current()
        .book.mutateAsync({ meetingEventId: 'mtg-t1', teacherId: 'u-301', studentId: OMAR, slotTime: taken })
        .catch(() => undefined);
    });
    expect(onError).toHaveBeenCalledTimes(1);
    expect(invalidate).toHaveBeenCalledWith({ queryKey: qk.meetings.all });
  });
});
