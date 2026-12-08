// C15: §6k exam timetable hook and handler against the mock backend (spec #56, spec-screens #19).
import { api, configureApi } from '../../../api/client';
import { endpoints } from '../../../api/endpoints';
import { isStudentExamTimetable, type StudentExamTimetable } from '../../../api/types/exams';
import { DEMO_LOGINS } from '../../../mocks/seed/people';
import { renderHook, setupMockBackend, signInAs, waitFor } from '../../../mocks/__testutils__/mockApi';
import { setMockScenario } from '../../../mocks/scenarios';
import { useExamTimetable } from '../api';

setupMockBackend();

async function settled<T extends { isSuccess: boolean; isError: boolean }>(hook: () => T) {
  const h = await renderHook(hook);
  await waitFor(() => expect(h.current().isSuccess || h.current().isError).toBe(true));
  return h;
}

describe('useExamTimetable', () => {
  it('student: the 1st term session (prototype), French next', async () => {
    await signInAs(DEMO_LOGINS.student);
    const h = await settled(() => useExamTimetable('stu-1041'));
    const data = h.current().data!;
    expect(isStudentExamTimetable(data)).toBe(true);
    const tt = data as StudentExamTimetable;
    expect(tt).toMatchObject({ session: '1st term exams', from: '2026-11-26', to: '2026-12-04', nextExam: { subject: 'French', date: '2026-11-26' } });
    expect(tt.items).toHaveLength(7);
    expect(tt.items[0]).toEqual({
      examSessionItemId: 'ex-freb9',
      subject: 'French',
      subjectCode: 'Fr',
      date: '2026-11-26',
      start: '08:00',
      end: '10:00',
      room: 'Hall A',
      seat: 'B-14',
      syllabus: 'Compréhension de texte, grammaire et production écrite.',
    });
    expect(tt.completed.map(c => [c.name, c.result, c.outOf20])).toEqual([
      ['Mathematics — Test 1', '35/40', 17.5],
      ['French — Production écrite', '29/40', 14.5],
    ]);
    expect(tt.rules).toHaveLength(6);
    expect(tt.official).toEqual([
      { name: 'Brevet mock exam (blanc)', month: '2027-03' },
      { name: 'Official Brevet exams (MEHE)', month: '2027-06' },
    ]);
  });

  it('server text follows Accept-Language', async () => {
    await signInAs(DEMO_LOGINS.student);
    configureApi({ acceptLanguage: () => 'fr' });
    const tt = (await api.call(endpoints.exams.timetable, { query: { studentId: 'stu-1041' } })) as StudentExamTimetable;
    expect(tt.session).toBe('Examens du 1er trimestre');
    expect(tt.rules[0].title).toBe('Arrive avant 07:40 et attends devant la salle A');
  });

  it('parent, Maya: Mathematics first (home), no official exams in EB6', async () => {
    await signInAs(DEMO_LOGINS.parent);
    const tt = (await api.call(endpoints.exams.timetable, { query: { studentId: 'stu-3188' } })) as StudentExamTimetable;
    expect(tt.nextExam).toEqual({ subject: 'Mathematics', date: '2026-11-30' });
    expect(tt.items[0]).toMatchObject({ room: 'Room 12', seat: 'A-07' });
    expect(tt.official).toEqual([]);
  });

  it('teacher: the exams of their classes with classes and isInvigilator', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    const h = await settled(() => useExamTimetable(undefined, { asTeacher: true }));
    const data = h.current().data!;
    expect(isStudentExamTimetable(data)).toBe(false);
    const items = 'items' in data ? data.items : [];
    expect(items[0]).toEqual({
      id: 'ex-freb9',
      subject: 'French',
      date: '2026-11-26',
      start: '08:00',
      end: '10:00',
      classes: ['EB9 A', 'EB9 B'],
      room: 'Hall A',
      isInvigilator: true,
    });
  });

  it('403 for another family, 400 without studentId for a student', async () => {
    await signInAs(DEMO_LOGINS.student);
    await expect(api.call(endpoints.exams.timetable, { query: { studentId: 'stu-3188' } })).rejects.toMatchObject({ status: 403, code: 'NOT_LINKED' });
    await expect(api.call(endpoints.exams.timetable, {})).rejects.toMatchObject({ status: 400 });
  });

  it('empty scenario: no items, no next exam; errors scenario: 500', async () => {
    await signInAs(DEMO_LOGINS.student);
    setMockScenario('empty');
    const empty = await settled(() => useExamTimetable('stu-1041'));
    expect(empty.current().data).toMatchObject({ items: [], completed: [], nextExam: null });
    setMockScenario('errors');
    const failed = await settled(() => useExamTimetable('stu-1041', { termId: 'term-1' }));
    expect(failed.current().error).toMatchObject({ status: 500 });
  });
});
