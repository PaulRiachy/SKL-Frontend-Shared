// C07: §6c hooks against the mock backend (spec-home.md #15 #16, spec-screens #04).
import { DEMO_LOGINS } from '../../../mocks/seed/people';
import { renderHook, signInAs, setupMockBackend, waitFor } from '../../../mocks/__testutils__/mockApi';
import { useStudentHome, useTeacherHome } from '../api';

setupMockBackend();

async function settled<T extends { isSuccess: boolean; isError: boolean }>(hook: () => T) {
  const h = await renderHook(hook);
  await waitFor(() => expect(h.current().isSuccess || h.current().isError).toBe(true));
  return h;
}

const PARENT_KEYS = ['kpis', 'forChild', 'recentActivity', 'feesSummary'];

describe('useStudentHome', () => {
  it('student: the spec example, without parent-only keys', async () => {
    await signInAs(DEMO_LOGINS.student);
    const h = await settled(() => useStudentHome('stu-1041'));
    const home = h.current().data!;
    expect(home).toMatchObject({
      student: { id: 'stu-1041', fullName: 'Omar Haddad', class: 'EB9 B' },
      termAverage: 15.6,
      homeworkDue: 2,
      nextExam: { subject: 'French', date: '2026-11-26', start: '08:00' },
    });
    expect(home.cards.map(c => c.type)).toEqual(['newMaterials', 'agenda', 'attendance', 'positiveNote']);
    for (const k of PARENT_KEYS) {
      expect(home).toHaveProperty(k, null);
    }
  });

  it('parent: adds kpis, forChild, recentActivity and feesSummary', async () => {
    await signInAs(DEMO_LOGINS.parent);
    const h = await settled(() => useStudentHome('stu-1041'));
    expect(h.current().data).toMatchObject({
      kpis: { attendancePct: 97, termAverage: 15.6 },
      feesSummary: { totalDue: 1770, nextDueDate: '2026-11-30' },
    });
    expect(h.current().data!.forChild!.length).toBeGreaterThan(0);
    expect(h.current().data!.recentActivity![0]).toEqual({ type: 'checkIn', title: 'Checked in · 07:41', at: expect.any(String) });
  });

  it('403 NOT_LINKED for another student', async () => {
    await signInAs(DEMO_LOGINS.student);
    const h = await settled(() => useStudentHome('stu-3188'));
    expect(h.current().error).toMatchObject({ status: 403, code: 'NOT_LINKED' });
  });

  it('waits for a studentId', async () => {
    await signInAs(DEMO_LOGINS.parent);
    const h = await renderHook(() => useStudentHome(undefined));
    expect(h.current().fetchStatus).toBe('idle');
  });
});

describe('useTeacherHome', () => {
  it('KPIs, today’s classes from the assignments, needs attention', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    const h = await settled(() => useTeacherHome());
    const home = h.current().data!;
    expect(home.termLabel).toBe('1st term');
    expect(home.kpis).toEqual({ classesToday: 3, totalStudents: 78, toGrade: 28, newMessages: 2 });
    expect(home.todaysClasses[0]).toEqual({
      classId: 'cls-eb9b',
      subject: 'Mathematics',
      group: 'EB9 B',
      period: 'P2',
      time: '08:40',
      room: '204',
      studentsCount: 28,
      attendanceSubmitted: false,
    });
    expect(home.needsAttention[0]).toEqual({ type: 'lessonLogMissing', title: 'Lesson log missing · EB9 B P2', classId: 'cls-eb9b' });
  });

  it('no classes on a Saturday; 403 for non-teachers', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    const sat = await settled(() => useTeacherHome('2026-11-21'));
    expect(sat.current().data!.todaysClasses).toEqual([]);

    await signInAs(DEMO_LOGINS.student);
    const s = await settled(() => useTeacherHome());
    expect(s.current().error).toMatchObject({ status: 403 });
  });
});
