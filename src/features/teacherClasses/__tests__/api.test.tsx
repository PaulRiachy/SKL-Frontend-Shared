// C29: §6s hooks against the mock backend (spec #107 My classes, #108 Class detail).
import { DEMO_LOGINS } from '../../../mocks/seed/people';
import { setMockScenario } from '../../../mocks/scenarios';
import { renderHook, signInAs, setupMockBackend, waitFor } from '../../../mocks/__testutils__/mockApi';
import { useClassDetail, useTeacherClasses } from '../api';

setupMockBackend();

async function settled<T extends { isSuccess: boolean; isError: boolean }>(hook: () => T) {
  const h = await renderHook(hook);
  await waitFor(() => expect(h.current().isSuccess || h.current().isError).toBe(true));
  return h;
}

describe('useTeacherClasses', () => {
  it('today: the spec example row for EB9 B, three classes, four courses, on Monday', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    const h = await settled(() => useTeacherClasses('today'));
    const data = h.current().data!;
    expect(data.termLabel).toBe('1st term 2026-2027');
    expect(data.totalAssigned).toBe(4);
    expect(data.classes.map(c => c.group)).toEqual(['EB9 B', 'EB9 A', 'S1 B', 'S1 B']);
    expect(data.classes[0]).toEqual({
      classId: 'cls-eb9b',
      classCourseId: 'cc-cls-eb9b-M',
      subjectId: 'subj-M',
      subjectCode: 'M',
      subjectName: 'Mathematics',
      group: 'EB9 B',
      gradeCode: 'EB9',
      room: '204',
      nextTime: '08:40',
      nextPeriod: 'P2',
      studentsCount: 28,
      isHomeroom: true,
      publishedAssessments: 3,
      classAvg: 13.9,
      mention: 'good',
    });
    expect(data.classes.filter(c => c.isHomeroom)).toHaveLength(1);
    // C43: one row per class AND subject; S1 B is taught in two subjects, each with its own course id.
    expect(data.classes.filter(c => c.classId === 'cls-s1b').map(c => [c.classCourseId, c.subjectCode])).toEqual([
      ['cc-cls-s1b-M', 'M'],
      ['cc-cls-s1b-Ph', 'Ph'],
    ]);
  });

  it('a grade code filters; an unknown filter is a 400', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    const s1 = await settled(() => useTeacherClasses('S1'));
    expect(s1.current().data!.classes.map(c => c.group)).toEqual(['S1 B', 'S1 B']); // Maths and Physics
    expect(s1.current().data!.totalAssigned).toBe(4);
    const bad = await settled(() => useTeacherClasses('XX'));
    expect(bad.current().error).toMatchObject({ status: 400 });
  });

  it('empty scenario: no rows; 403 for a student', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    setMockScenario('empty');
    const empty = await settled(() => useTeacherClasses('all'));
    expect(empty.current().data!.classes).toEqual([]);
    setMockScenario(null);
    await signInAs(DEMO_LOGINS.student);
    const student = await settled(() => useTeacherClasses('all'));
    expect(student.current().error).toMatchObject({ status: 403 });
  });
});

describe('useClassDetail', () => {
  it('stats and the full alphabetical roster with today’s status', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    const h = await settled(() => useClassDetail('cls-eb9b'));
    const d = h.current().data!;
    expect(d).toMatchObject({
      classId: 'cls-eb9b',
      subjectName: 'Mathematics',
      group: 'EB9 B',
      room: '204',
      stats: { classAvg: 13.9, attendanceRate: 96, assignmentsCount: 4 },
    });
    expect(d.students).toHaveLength(28);
    expect(d.students[0]).toEqual({ studentId: 'stu-9b09', fullName: 'Adam Khoury', rollNumber: 1, todayAttendance: 'present' });
    expect(d.students.find(s => s.fullName === 'Omar Haddad')).toMatchObject({ studentId: 'stu-1041', todayAttendance: 'present' });
    expect(d.students.find(s => s.fullName === 'Nour Bishara')!.todayAttendance).toBe('absent');
  });

  it('another day has no attendance yet', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    const h = await settled(() => useClassDetail('cls-eb9b', '2026-11-17'));
    expect(h.current().data!.students.every(s => s.todayAttendance === null)).toBe(true);
  });

  it('403 CLASS_NOT_ASSIGNED for a class she doesn’t teach; waits for a classId', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    const h = await settled(() => useClassDetail('cls-eb6a'));
    expect(h.current().error).toMatchObject({ status: 403, code: 'CLASS_NOT_ASSIGNED' });
    const idle = await renderHook(() => useClassDetail(undefined));
    expect(idle.current().fetchStatus).toBe('idle');
  });
});

describe('useTeacherClasses with a term', () => {
  it('termId picks the term; an unknown one is a 404', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    const ok = await settled(() => useTeacherClasses('all', 'term-1'));
    expect(ok.current().data!.termLabel).toBe('1st term 2026-2027');
    const bad = await settled(() => useTeacherClasses('all', 'term-x'));
    expect(bad.current().error).toMatchObject({ status: 404 });
  });
});
