// C13: §6d timetable hook against the mock backend (spec #17, spec-screens #06).
import { DEMO_LOGINS } from '../../../mocks/seed/people';
import { renderHook, setupMockBackend, signInAs, waitFor } from '../../../mocks/__testutils__/mockApi';
import { setMockScenario } from '../../../mocks/scenarios';
import { useTimetableWeek } from '../api';

setupMockBackend();

async function settled<T extends { isSuccess: boolean; isError: boolean }>(hook: () => T) {
  const h = await renderHook(hook);
  await waitFor(() => expect(h.current().isSuccess || h.current().isError).toBe(true));
  return h;
}

describe('useTimetableWeek', () => {
  it('student: Mon–Fri of the week, Monday as in the prototype (P2 Maths with Ms. Khoury)', async () => {
    await signInAs(DEMO_LOGINS.student);
    const h = await settled(() => useTimetableWeek('stu-1041', '2026-11-16'));
    const week = h.current().data!;
    expect(week).toMatchObject({ weekOf: '2026-11-16', dayStart: '07:50', dayEnd: '14:20' });
    expect(week.days.map(d => d.date)).toEqual(['2026-11-16', '2026-11-17', '2026-11-18', '2026-11-19', '2026-11-20']);
    const monday = week.days[0].periods;
    expect(monday.find(p => p.type === 'period' && p.period === 2)).toEqual({
      type: 'period',
      period: 2,
      start: '08:40',
      end: '09:30',
      subject: 'Mathematics',
      code: 'M',
      teacher: 'Ms. Khoury',
      className: null,
      room: '204',
      online: null,
      joinUrl: null,
    });
    expect(monday.filter(p => p.type === 'break').map(p => p.start)).toEqual(['10:20', '12:20']);
    // The one-off online lesson (spec example: Life & Earth Sciences online).
    expect(week.days[0].periods.find(p => p.type === 'period' && p.period === 4)).toMatchObject({
      code: 'Bi',
      online: true,
      joinUrl: 'https://meet.alarz.edu.lb/eb9b-bio',
    });
  });

  it('teacher: own periods with className instead of teacher', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    const h = await settled(() => useTimetableWeek(undefined, '2026-11-16', { asTeacher: true }));
    const lessons = h.current().data!.days[0].periods.filter(p => p.type === 'period');
    expect(lessons.length).toBeGreaterThan(0);
    for (const l of lessons) {
      expect(['Mathematics', 'Physics & Chemistry']).toContain(l.subject); // she also teaches Physics in S1 B (C43)
      expect(l).toMatchObject({ className: expect.any(String) });
      expect(l).toHaveProperty('teacher', null);
    }
  });

  it('400 when weekOf is not a Monday', async () => {
    await signInAs(DEMO_LOGINS.student);
    const h = await settled(() => useTimetableWeek('stu-1041', '2026-11-17'));
    expect(h.current().error).toMatchObject({ status: 400, code: 'INVALID_FIELDS' });
  });

  it('403 NOT_LINKED for another student', async () => {
    await signInAs(DEMO_LOGINS.student);
    const h = await settled(() => useTimetableWeek('stu-3188', '2026-11-16'));
    expect(h.current().error).toMatchObject({ status: 403, code: 'NOT_LINKED' });
  });

  it('empty scenario: days without periods', async () => {
    await signInAs(DEMO_LOGINS.student);
    setMockScenario('empty');
    const h = await settled(() => useTimetableWeek('stu-1041', '2026-11-16'));
    expect(h.current().data!.days.every(d => d.periods.length === 0)).toBe(true);
  });

  it('waits for a studentId', async () => {
    await signInAs(DEMO_LOGINS.parent);
    const h = await renderHook(() => useTimetableWeek(undefined, '2026-11-16'));
    expect(h.current().fetchStatus).toBe('idle');
  });
});
