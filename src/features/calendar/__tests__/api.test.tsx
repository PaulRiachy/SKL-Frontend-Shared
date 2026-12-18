// C14: §6d calendar hook and handler against the mock backend (spec #18, spec-screens #07).
import { api } from '../../../api/client';
import { endpoints } from '../../../api/endpoints';
import { qk } from '../../../api/queryKeys';
import { DEMO_LOGINS } from '../../../mocks/seed/people';
import { renderHook, setupMockBackend, signInAs, waitFor } from '../../../mocks/__testutils__/mockApi';
import { setMockScenario } from '../../../mocks/scenarios';
import { useCalendarMonth } from '../api';

setupMockBackend();

async function settled<T extends { isSuccess: boolean; isError: boolean }>(hook: () => T) {
  const h = await renderHook(hook);
  await waitFor(() => expect(h.current().isSuccess || h.current().isError).toBe(true));
  return h;
}

describe('useCalendarMonth', () => {
  it('student: the prototype November, sorted, no parent-only rows', async () => {
    await signInAs(DEMO_LOGINS.student);
    const h = await settled(() => useCalendarMonth('stu-1041', '2026-11'));
    const items = h.current().data!.items;
    expect(items.map(i => [i.date, i.type])).toEqual([
      ['2026-11-18', 'deadline'],
      ['2026-11-18', 'meeting'],
      ['2026-11-20', 'event'],
      ['2026-11-22', 'holiday'],
      ['2026-11-23', 'deadline'],
      ['2026-11-26', 'exam'],
    ]);
    expect(items[0]).toEqual({
      date: '2026-11-18',
      type: 'deadline',
      title: "Maths — Thales' theorem worksheet due",
      homeworkId: 'hw-412',
      start: null,
      end: null,
      bookingId: null,
      studentId: null,
      studentFirstName: null,
    });
    expect(items.find(i => i.type === 'meeting')).toMatchObject({ start: '15:00' });
    expect(items.some(i => i.type === 'feeDue' || i.type === 'meetingBooked')).toBe(false);
  });

  it('student: December holds the exams end, report cards and the break', async () => {
    await signInAs(DEMO_LOGINS.student);
    const h = await settled(() => useCalendarMonth('stu-1041', '2026-12'));
    expect(h.current().data!.items.map(i => i.title)).toEqual([
      'Trip to the Cedars',
      '1st term exams end',
      '1st term report cards',
      'Christmas & New Year break begins',
    ]);
  });

  it('a multi-day trip carries endDate, category and location, and shows in a range that starts inside it', async () => {
    await signInAs(DEMO_LOGINS.student);
    const trip = (await api.call(endpoints.calendar.range, { query: { from: '2026-12-04', to: '2026-12-05', studentId: 'stu-1041' } })).items.find(
      i => i.title === 'Trip to the Cedars',
    );
    expect(trip).toMatchObject({ date: '2026-12-03', endDate: '2026-12-04', category: 'trip', location: 'Bsharri' });
  });

  it('parent, one child: booked meetings and fee dues too (spec #07 example)', async () => {
    await signInAs(DEMO_LOGINS.parent);
    const h = await settled(() => useCalendarMonth('stu-1041', '2026-11'));
    const items = h.current().data!.items;
    expect(items.find(i => i.type === 'meetingBooked')).toMatchObject({
      bookingId: 'bkg-401',
      title: 'Ms. Khoury · 15:20',
      studentId: 'stu-1041',
      studentFirstName: 'Omar',
    });
    expect(items.find(i => i.type === 'holiday')).toHaveProperty('studentFirstName', null);
    expect(items.find(i => i.type === 'feeDue')).toMatchObject({ date: '2026-11-30', title: 'School bus — 1st term' });
  });

  it('parent, no studentId: all children, their rows tagged, school-wide rows once', async () => {
    await signInAs(DEMO_LOGINS.parent);
    const h = await settled(() => useCalendarMonth(undefined, '2026-11', { allChildren: true }));
    const items = h.current().data!.items;
    expect(new Set(items.map(i => i.studentFirstName).filter(Boolean))).toEqual(new Set(['Omar', 'Maya']));
    expect(items.filter(i => i.title === 'Independence Day 🇱🇧')).toEqual([
      { date: '2026-11-22', type: 'holiday', title: 'Independence Day 🇱🇧', start: null, end: null, homeworkId: null, bookingId: null, studentId: null, studentFirstName: null },
    ]);
    expect(items.filter(i => i.type === 'deadline').every(i => !!i.studentId)).toBe(true);
    expect(items.find(i => i.studentFirstName === 'Maya' && i.type === 'deadline')).toMatchObject({ homeworkId: 'hw-503' });
    const dates = items.map(i => i.date);
    expect([...dates].sort()).toEqual(dates);
  });

  it('teacher: school events, invigilation and own bookings, no class deadlines', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    const h = await settled(() => useCalendarMonth(undefined, '2026-11', { asTeacher: true }));
    const types = h.current().data!.items.map(i => i.type);
    expect(types).toContain('invigilation');
    expect(types).toContain('meetingBooked');
    expect(types).not.toContain('deadline');
  });

  it('403 NOT_LINKED for another student', async () => {
    await signInAs(DEMO_LOGINS.student);
    const h = await settled(() => useCalendarMonth('stu-3188', '2026-11'));
    expect(h.current().error).toMatchObject({ status: 403, code: 'NOT_LINKED' });
  });

  it('empty scenario: no items', async () => {
    await signInAs(DEMO_LOGINS.student);
    setMockScenario('empty');
    const h = await settled(() => useCalendarMonth('stu-1041', '2026-11'));
    expect(h.current().data!.items).toEqual([]);
  });

  it('prefetches the months either side', async () => {
    await signInAs(DEMO_LOGINS.student);
    const h = await settled(() => useCalendarMonth('stu-1041', '2026-11'));
    await waitFor(() => expect(h.client.getQueryData(qk.calendar.range('stu-1041', '2026-12-01', '2026-12-31'))).toBeDefined());
    expect(h.client.getQueryState(qk.calendar.range('stu-1041', '2026-10-01', '2026-10-31'))).toBeDefined();
  });

  it('waits for a studentId', async () => {
    await signInAs(DEMO_LOGINS.parent);
    const h = await renderHook(() => useCalendarMonth(undefined, '2026-11'));
    expect(h.current().fetchStatus).toBe('idle');
  });
});

describe('GET /calendar range rules', () => {
  const call = (from: string, to: string) =>
    api.call(endpoints.calendar.range, { query: { from, to, studentId: 'stu-1041' } });

  it.each([
    ['not a date', '2026-11-xx', '2026-11-30'],
    ['to before from', '2026-11-30', '2026-11-01'],
    ['longer than 62 days', '2026-09-01', '2026-12-31'],
  ])('400 VALIDATION: %s', async (_label, from, to) => {
    await signInAs(DEMO_LOGINS.student);
    await expect(call(from, to)).rejects.toMatchObject({ status: 400, code: 'INVALID_FIELDS' });
  });

  it('a one-day range works', async () => {
    await signInAs(DEMO_LOGINS.student);
    const res = await call('2026-11-18', '2026-11-18');
    expect(res.items).toHaveLength(2);
  });
});
