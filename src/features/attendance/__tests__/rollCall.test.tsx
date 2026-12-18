// C30: roll call hooks (#69 GET / #70 PUT, spec-screens #50) against the mock backend. Mock "now" is
// Mon 16 Nov 2026 09:41 Beirut: P2 (08:40) has started, P4 (10:40) has not.
import { act } from 'react-test-renderer';
import { api } from '../../../api/client';
import { endpoints } from '../../../api/endpoints';
import { qk } from '../../../api/queryKeys';
import type { SaveRollCallResponse } from '../../../api/types/attendance';
import { DEMO_LOGINS } from '../../../mocks/seed/people';
import { db } from '../../../mocks/db';
import { renderHook, setupMockBackend, signInAs, waitFor } from '../../../mocks/__testutils__/mockApi';
import { useRollCall, useSaveRollCall } from '../api';

setupMockBackend();

const TODAY = '2026-11-16';
const OMAR = 'stu-1041';

async function settled<T extends { isSuccess: boolean; isError: boolean }>(hook: () => T) {
  const h = await renderHook(hook);
  await waitFor(() => expect(h.current().isSuccess || h.current().isError).toBe(true));
  return h;
}

describe('useRollCall', () => {
  it('not taken yet: the alphabetical roster, every status null', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    const h = await settled(() => useRollCall('cls-eb9b', TODAY, 2));
    const d = h.current().data!;
    expect(d.alreadySubmitted).toBe(false);
    expect(d.entries).toHaveLength(db.rosters['cls-eb9b'].length);
    expect(d.entries[0]).toMatchObject({ rollNumber: 1, status: null });
    expect(d.entries.map(e => e.rollNumber)).toEqual(d.entries.map((_, i) => i + 1));
    expect(d.entries.every(e => e.status === null)).toBe(true);
  });

  it('is disabled until class, date and period are known', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    const h = await renderHook(() => useRollCall('cls-eb9b', TODAY, undefined));
    expect(h.current().fetchStatus).toBe('idle');
  });

  it('403 CLASS_NOT_ASSIGNED for another class; 403 for a student; 400 for a bad period', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    const other = await settled(() => useRollCall('cls-eb6a', TODAY, 2));
    expect(other.current().error).toMatchObject({ status: 403, code: 'CLASS_NOT_ASSIGNED' });
    const bad = await settled(() => useRollCall('cls-eb9b', TODAY, 9));
    expect(bad.current().error).toMatchObject({ status: 400 });
    await signInAs(DEMO_LOGINS.student);
    const student = await settled(() => useRollCall('cls-eb9b', TODAY, 2));
    expect(student.current().error).toMatchObject({ status: 403 });
  });
});

describe('useSaveRollCall', () => {
  it('saves, reads back as submitted, updates the roster, Home and the parents’ alerts', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    const roster = db.rosters['cls-eb9b'];
    const entries = roster.map(s => ({ studentId: s.studentId, status: 'present' as const }));
    const omar = entries.find(e => e.studentId === OMAR)!;
    Object.assign(omar, { status: 'late', minutesLate: 6 });
    const parentNotes = db.notifications.filter(n => n.userId === 'u-201').length;
    const alerts = db.attendance[OMAR][db.school.activeTermId].pendingAlerts.length;

    const h = await renderHook(() => useSaveRollCall());
    const spy = jest.spyOn(h.client, 'invalidateQueries');
    let res: SaveRollCallResponse = { saved: 0 };
    await act(async () => {
      res = await h.current().mutateAsync({ classId: 'cls-eb9b', date: TODAY, period: 2, entries });
    });
    expect(res).toEqual({ saved: roster.length, alertsSent: 1 });
    expect(spy).toHaveBeenCalledWith({ queryKey: qk.attendance.all });
    expect(spy).toHaveBeenCalledWith({ queryKey: qk.teacherClasses.all });

    const back = await api.call(endpoints.attendance.rollCall, { path: { classId: 'cls-eb9b' }, query: { date: TODAY, period: 2 } });
    expect(back.alreadySubmitted).toBe(true);
    expect(back.entries.find(e => e.studentId === OMAR)).toMatchObject({ status: 'late', minutesLate: 6 });
    expect(roster.find(s => s.studentId === OMAR)!.todayAttendance).toBe('late');
    expect(db.teacherStats['u-301'].today.find(t => t.classId === 'cls-eb9b')!.attendanceSubmitted).toBe(true);
    expect(db.attendance[OMAR][db.school.activeTermId].pendingAlerts).toHaveLength(alerts + 1);
    expect(db.notifications.filter(n => n.userId === 'u-201')).toHaveLength(parentNotes + 1);

    // Saved again unchanged: no second alert.
    await api.call(endpoints.attendance.saveRollCall, { path: { classId: 'cls-eb9b' }, query: { date: TODAY, period: 2 }, body: { entries } });
    expect(db.attendance[OMAR][db.school.activeTermId].pendingAlerts).toHaveLength(alerts + 1);
  });

  it('a later period keeps the day status; a duplicate student is a 400', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    const roster = db.rosters['cls-eb9b'];
    const all = (status: 'present' | 'absent') => roster.map(s => ({ studentId: s.studentId, status }));
    const at = (period: number, entries: ReturnType<typeof all>) =>
      api.call(endpoints.attendance.saveRollCall, { path: { classId: 'cls-eb9b' }, query: { date: TODAY, period }, body: { entries } });
    await at(1, all('present'));
    await at(2, all('absent'));
    expect(roster[0].todayAttendance).toBe('present');
    await expect(at(2, [...all('present').slice(0, 1), ...all('present').slice(0, 1)])).rejects.toMatchObject({ status: 400 });
  });

  it('422 ATTENDANCE_FUTURE_PERIOD before the bell; 400 for minutesLate on a present row', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    const studentId = db.rosters['cls-eb9a'][0].studentId;
    await expect(
      api.call(endpoints.attendance.saveRollCall, {
        path: { classId: 'cls-eb9a' },
        query: { date: TODAY, period: 4 },
        body: { entries: [{ studentId, status: 'present' }] },
      }),
    ).rejects.toMatchObject({ status: 422, code: 'ATTENDANCE_FUTURE_PERIOD' });
    await expect(
      api.call(endpoints.attendance.saveRollCall, {
        path: { classId: 'cls-eb9a' },
        query: { date: TODAY, period: 1 },
        body: { entries: db.rosters['cls-eb9a'].map((s, i) => ({ studentId: s.studentId, status: 'present' as const, ...(i === 0 ? { minutesLate: 3 } : {}) })) },
      }),
    ).rejects.toMatchObject({ status: 400 });
  });

  it('422 ATTENDANCE_ROSTER_MISMATCH unless the whole roster is sent; 422 ATTENDANCE_NON_SCHOOL_DAY on a weekend; periods 1–8', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    const roster = db.rosters['cls-eb9b'];
    const save = (query: { date: string; period: number }, entries: { studentId: string; status: 'present' }[]) =>
      api.call(endpoints.attendance.saveRollCall, { path: { classId: 'cls-eb9b' }, query, body: { entries } });
    const whole = roster.map(s => ({ studentId: s.studentId, status: 'present' as const }));
    await expect(save({ date: TODAY, period: 1 }, whole.slice(1))).rejects.toMatchObject({ status: 422, code: 'ATTENDANCE_ROSTER_MISMATCH' });
    await expect(save({ date: TODAY, period: 1 }, [...whole.slice(1), { studentId: 'stu-nobody', status: 'present' }])).rejects.toMatchObject({ status: 422, code: 'ATTENDANCE_ROSTER_MISMATCH' });
    await expect(save({ date: '2026-11-14', period: 1 }, whole)).rejects.toMatchObject({ status: 422, code: 'ATTENDANCE_NON_SCHOOL_DAY' });
    await expect(save({ date: TODAY, period: 9 }, whole)).rejects.toMatchObject({ status: 400 });
    await expect(save({ date: TODAY, period: 0 }, whole)).rejects.toMatchObject({ status: 400 });
  });
});
