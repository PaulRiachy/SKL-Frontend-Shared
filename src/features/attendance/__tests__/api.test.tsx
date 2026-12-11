// C15: §6l attendance hook and handler against the mock backend (spec #68, spec-screens #25).
import { api } from '../../../api/client';
import { endpoints } from '../../../api/endpoints';
import { DEMO_LOGINS } from '../../../mocks/seed/people';
import { renderHook, setupMockBackend, signInAs, waitFor } from '../../../mocks/__testutils__/mockApi';
import { setMockScenario } from '../../../mocks/scenarios';
import { useAttendance } from '../api';

setupMockBackend();

async function settled<T extends { isSuccess: boolean; isError: boolean }>(hook: () => T) {
  const h = await renderHook(hook);
  await waitFor(() => expect(h.current().isSuccess || h.current().isError).toBe(true));
  return h;
}

describe('useAttendance', () => {
  it('student: the prototype term, newest day first, no pendingAlerts key', async () => {
    await signInAs(DEMO_LOGINS.student);
    const h = await settled(() => useAttendance('stu-1041'));
    const data = h.current().data!;
    expect(data).toMatchObject({ daysAttended: 32, schoolDays: 33, rate: 97, late: 1, absent: 0, excused: 1 });
    expect(data.pendingAlerts).toBeNull();
    expect(data.days[0]).toEqual({ date: '2026-11-16', status: 'present', note: null });
    expect(data.days.find(d => d.status === 'late')).toEqual({ date: '2026-11-12', status: 'late', note: 'arrived 08:05' });
    expect(data.days).toHaveLength(8);
  });

  it('parent: pending alerts (spec #25 example)', async () => {
    await signInAs(DEMO_LOGINS.parent);
    const data = await api.call(endpoints.attendance.forStudent, { path: { studentId: 'stu-1041' } });
    expect(data.pendingAlerts).toEqual([
      { attendanceRecordId: 'att-8841', date: '2026-11-12', status: 'late', period: 1, subject: 'Arabic', minutesLate: 12, excuseStatus: 'pending' },
    ]);
  });

  it('a term with no roll call yet: zeros; unknown term 404; another family 403', async () => {
    await signInAs(DEMO_LOGINS.student);
    await expect(api.call(endpoints.attendance.forStudent, { path: { studentId: 'stu-1041' }, query: { termId: 'term-2' } })).resolves.toMatchObject({
      schoolDays: 0,
      days: [],
    });
    await expect(api.call(endpoints.attendance.forStudent, { path: { studentId: 'stu-1041' }, query: { termId: 'nope' } })).rejects.toMatchObject({ status: 404 });
    await expect(api.call(endpoints.attendance.forStudent, { path: { studentId: 'stu-3188' } })).rejects.toMatchObject({ status: 403, code: 'NOT_LINKED' });
  });

  it("teacher of the student's class: allowed, without pendingAlerts (S P T)", async () => {
    await signInAs(DEMO_LOGINS.teacher);
    const data = await api.call(endpoints.attendance.forStudent, { path: { studentId: 'stu-1041' } });
    expect(data.rate).toBe(97);
    expect(data.pendingAlerts).toBeNull();
    await expect(api.call(endpoints.attendance.forStudent, { path: { studentId: 'stu-3188' } })).rejects.toMatchObject({ status: 403 });
  });

  it('empty and errors scenarios', async () => {
    await signInAs(DEMO_LOGINS.student);
    setMockScenario('empty');
    const empty = await settled(() => useAttendance('stu-1041'));
    expect(empty.current().data).toMatchObject({ schoolDays: 0, days: [] });
    setMockScenario('errors');
    const failed = await settled(() => useAttendance('stu-1041', 'term-1'));
    expect(failed.current().error).toMatchObject({ status: 500 });
  });
});
