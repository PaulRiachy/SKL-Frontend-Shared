// C17: §6i grades hooks and handlers against the mock backend (spec #39–#40, spec-screens #14–#15).
import { api } from '../../../api/client';
import { endpoints } from '../../../api/endpoints';
import { DEMO_LOGINS } from '../../../mocks/seed/people';
import { renderHook, setupMockBackend, signInAs, waitFor } from '../../../mocks/__testutils__/mockApi';
import { setMockScenario } from '../../../mocks/scenarios';
import { useStudentGrades, useSubjectGrades } from '../api';

setupMockBackend();

async function settled<T extends { isSuccess: boolean; isError: boolean }>(hook: () => T) {
  const h = await renderHook(hook);
  await waitFor(() => expect(h.current().isSuccess || h.current().isError).toBe(true));
  return h;
}

describe('useStudentGrades', () => {
  it('student: 15.6 very good, prototype subject averages, no rank (setting off)', async () => {
    await signInAs(DEMO_LOGINS.student);
    const h = await settled(() => useStudentGrades('stu-1041'));
    const g = h.current().data!;
    expect(g).toMatchObject({ generalAverage: 15.6, mention: 'veryGood', deltaFromLastTerm: 0.9 });
    expect(g.rank).toBeNull();
    expect(g.classSize).toBeNull();
    expect(g.trend.map(t => t.average)).toEqual([13.6, 14.2, 14.7]);
    expect(g.subjects.map(s => [s.code, s.average, s.mention, s.marks, s.coefficient])).toEqual([
      ['M', 17.9, 'excellent', 3, 4],
      ['Ar', 14.3, 'veryGood', 2, 4],
      ['Fr', 14, 'veryGood', 2, 4],
      ['En', 16.4, 'excellent', 2, 3],
      ['Ph', 16, 'excellent', 2, 3],
      ['Bi', 16.6, 'excellent', 2, 3],
      ['Hi', 14, 'veryGood', 2, 2],
      ['PE', 16, 'excellent', 1, 0],
    ]);
    expect(g.subjects[0]).toMatchObject({ subjectId: 'sub-m', name: 'Mathematics', teacher: 'Ms. Dana Khoury' });
  });

  it('parent: Maya with rank and class size', async () => {
    await signInAs(DEMO_LOGINS.parent);
    const g = await api.call(endpoints.grades.forStudent, { path: { studentId: 'stu-3188' } });
    expect(g).toMatchObject({ generalAverage: 16.4, mention: 'Excellent', calculationStatus: 'ready', rank: 2, classSize: 25 });
  });

  it('teacher of the class may read it', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    const g = await api.call(endpoints.grades.forStudent, { path: { studentId: 'stu-1041' } });
    expect(g.generalAverage).toBe(15.6);
    expect(g.rank).toBe(4);
  });

  it('403 NOT_LINKED for another student', async () => {
    await signInAs(DEMO_LOGINS.student);
    await expect(api.call(endpoints.grades.forStudent, { path: { studentId: 'stu-3188' } })).rejects.toMatchObject({
      status: 403,
      code: 'NOT_LINKED',
    });
  });

  it('empty scenario: no subjects, null average', async () => {
    await signInAs(DEMO_LOGINS.student);
    setMockScenario('empty');
    const g = await api.call(endpoints.grades.forStudent, { path: { studentId: 'stu-1041' } });
    expect(g).toMatchObject({ generalAverage: null, mention: null, deltaFromLastTerm: null, trend: [], subjects: [], calculationStatus: 'pendingCalculation' });
  });
});

describe('useSubjectGrades', () => {
  it('Mathematics: published assessments only, newest first, out of 20', async () => {
    await signInAs(DEMO_LOGINS.student);
    const h = await settled(() => useSubjectGrades('stu-1041', 'sub-m'));
    const s = h.current().data!;
    expect(s).toMatchObject({ subject: 'Mathematics', teacher: 'Ms. Dana Khoury', average: 17.9, mention: 'excellent' });
    expect(s.assessments.map(a => [a.assessmentId, a.type, a.weightPct, a.score, a.max, a.outOf20])).toEqual([
      ['asm-94', 'homework', 5, 10, 10, 20],
      ['asm-88', 'quiz', 15, 18, 20, 18],
      ['asm-71', 'test', 30, 35, 40, 17.5],
    ]);
  });

  it('an unmarked assessment is hidden (Maya, sciences)', async () => {
    await signInAs(DEMO_LOGINS.parent);
    const s = await api.call(endpoints.grades.subject, { path: { studentId: 'stu-3188', subjectId: 'sub-sc6' } });
    expect(s.assessments).toHaveLength(1);
  });

  it('404 for a subject the class is not taught', async () => {
    await signInAs(DEMO_LOGINS.student);
    await expect(
      api.call(endpoints.grades.subject, { path: { studentId: 'stu-1041', subjectId: 'sub-art' } }),
    ).rejects.toMatchObject({ status: 404 });
  });
});
