// C31: teacher gradebook hooks (#41–#48, spec-screens #51–#55) against the mock backend (ADR-039).
import { act } from 'react-test-renderer';
import { api } from '../../../api/client';
import { endpoints } from '../../../api/endpoints';
import { qk } from '../../../api/queryKeys';
import { DEMO_LOGINS } from '../../../mocks/seed/people';
import { db } from '../../../mocks/db';
import { setMockScenario } from '../../../mocks/scenarios';
import { renderHook, setupMockBackend, signInAs, waitFor } from '../../../mocks/__testutils__/mockApi';
import {
  useAssessment,
  useClassGradebook,
  useCreateAssessment,
  useDeleteAssessment,
  useExportAssessment,
  usePublishAssessment,
  useSetScore,
  useUpdateAssessment,
} from '../api';

setupMockBackend();

const OMAR = 'stu-1041';
const QUIZ = 'asm-88';
const EXAM = 'asm-99';
const COURSE = 'cc-cls-eb9b-M';

/** The row's current edit token (C43): every score write needs it. */
async function tokenOf(assessmentId: string, studentId: string): Promise<string> {
  const d = await api.call(endpoints.gradebook.assessment, { path: { id: assessmentId } });
  return d.scores.find(s => s.studentId === studentId)!.editToken;
}

async function settled<T extends { isSuccess: boolean; isError: boolean }>(hook: () => T) {
  const h = await renderHook(hook);
  await waitFor(() => expect(h.current().isSuccess || h.current().isError).toBe(true));
  return h;
}

const create = (title: string, weightPct: number) =>
  api.call(endpoints.gradebook.createAssessment, {
    path: { classId: 'cls-eb9b' },
    body: { classCourseId: COURSE, title, type: 'quiz', termId: 'term-1', maxScore: 20, weightPct },
  });

describe('useClassGradebook', () => {
  it('EB9 B: the spec shape, prototype numbers, every roster student', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    const h = await settled(() => useClassGradebook('cls-eb9b', COURSE));
    const g = h.current().data!;
    expect(g).toMatchObject({ isTermLocked: false, classAvg: 13.9, mention: 'good', publishedCount: 3, totalCount: 4 });
    expect(g.assessments.map(a => [a.id, a.status, a.avg])).toEqual([
      [QUIZ, 'published', 14],
      ['asm-71', 'published', 13.7],
      ['asm-94', 'published', 14.3],
      [EXAM, 'draft', null],
    ]);
    expect(g.students).toHaveLength(28);
    const omar = g.students.find(s => s.studentId === OMAR)!;
    expect(omar).toMatchObject({ fullName: 'Omar Haddad', termAvg: 17.9, mention: 'excellent' });
    expect(omar.breakdown.map(b => b.score)).toEqual([18, 35, 10, null]);
    const marc = g.students.find(s => s.fullName === 'Marc Daher')!;
    expect(marc.breakdown[0]).toEqual({ assessmentId: QUIZ, score: null, maxScore: 20, isAbsent: true });
    expect(marc.termAvg).toBe(16);
  });

  it('403 CLASS_NOT_ASSIGNED, 403 for a student, empty scenario', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    const other = await settled(() => useClassGradebook('cls-eb6a', 'cc-cls-eb6a-M6'));
    expect(other.current().error).toMatchObject({ status: 403, code: 'CLASS_NOT_ASSIGNED' });
    setMockScenario('empty');
    const empty = await settled(() => useClassGradebook('cls-eb9a', 'cc-cls-eb9a-M'));
    expect(empty.current().data).toMatchObject({ assessments: [], students: [], classAvg: null });
    setMockScenario(null);
    await signInAs(DEMO_LOGINS.student);
    const student = await settled(() => useClassGradebook('cls-eb9b', COURSE));
    expect(student.current().error).toMatchObject({ status: 403 });
  });
});

describe('useAssessment', () => {
  it('raw class average, graded count, scores with feedback and absence', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    const h = await settled(() => useAssessment(QUIZ));
    const a = h.current().data!;
    expect(a).toMatchObject({ id: QUIZ, status: 'published', maxScore: 20, weightPct: 15, classAverage: 14, gradedCount: 27, totalStudents: 28 });
    expect(a.scores.find(s => s.studentId === OMAR)).toEqual({ studentId: OMAR, fullName: 'Omar Haddad', score: 18, isAbsent: false, feedback: 'Very clean proof on Q3.', editToken: expect.stringMatching(/^(not-created|sc-.+\.[0-9a-f]{8})$/) });
    expect(a.scores.find(s => s.fullName === 'Marc Daher')).toMatchObject({ score: null, isAbsent: true });
  });
});

describe('create / update / delete', () => {
  it('creates a draft, refreshes the gradebook and My classes; weight over 100 → 422; duplicate → 409', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    const h = await renderHook(() => useCreateAssessment('cls-eb9b'));
    const spy = jest.spyOn(h.client, 'invalidateQueries');
    let id = '';
    await act(async () => {
      id = (await h.current().mutateAsync({ classCourseId: COURSE, title: 'Quiz — Pythagoras', type: 'quiz', termId: 'term-1', maxScore: 20, weightPct: 10 })).id;
    });
    expect(spy).toHaveBeenCalledWith({ queryKey: qk.gradebook.all });
    expect(spy).toHaveBeenCalledWith({ queryKey: qk.teacherClasses.all });
    const g = await api.call(endpoints.gradebook.forClass, { path: { classId: 'cls-eb9b' }, query: { classCourseId: COURSE } });
    expect(g.assessments.find(a => a.id === id)).toMatchObject({ status: 'draft', avg: null, weightPct: 10 });
    // 90 + 10 = 100 now: any more is too much.
    await expect(create('One more', 1)).rejects.toMatchObject({ status: 422, code: 'ASSESSMENT_WEIGHT_BUDGET_EXCEEDED' });
    await expect(create('quiz — pythagoras', 0.5)).rejects.toMatchObject({ status: 409, code: 'ASSESSMENT_TITLE_EXISTS' });
    await expect(create('', 5)).rejects.toMatchObject({ status: 400 });
  });

  it('edits fields; max below an existing score → 422; locked term → 409', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    const h = await renderHook(() => useUpdateAssessment(QUIZ));
    await act(async () => {
      await h.current().mutateAsync({ title: 'Quiz 2 — Radicals', weightPct: 15 });
    });
    expect(db.gradebooks[0].assessments[0].title).toBe('Quiz 2 — Radicals');
    // Omar's student view follows (write-through to his grades).
    expect(db.grades[OMAR]['term-1'].find(s => s.code === 'M')!.assessments[0].name).toBe('Quiz 2 — Radicals');
    await expect(
      api.call(endpoints.gradebook.updateAssessment, { path: { id: QUIZ }, body: { maxScore: 10 } }),
    ).rejects.toMatchObject({ status: 422, code: 'MAX_BELOW_SCORE' });
    db.terms[0].isLocked = true;
    await expect(
      api.call(endpoints.gradebook.updateAssessment, { path: { id: QUIZ }, body: { title: 'x' } }),
    ).rejects.toMatchObject({ status: 409, code: 'TERM_LOCKED' });
  });

  it('deletes a draft only', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    await expect(api.call(endpoints.gradebook.deleteAssessment, { path: { id: QUIZ } })).rejects.toMatchObject({
      status: 409,
      code: 'NOT_A_DRAFT',
    });
    const h = await renderHook(() => useDeleteAssessment(EXAM));
    await act(async () => {
      await h.current().mutateAsync();
    });
    expect(db.gradebooks[0].assessments.map(a => a.id)).not.toContain(EXAM);
    await expect(api.call(endpoints.gradebook.assessment, { path: { id: EXAM } })).rejects.toMatchObject({ status: 404 });
  });
});

describe('useSetScore', () => {
  it('saves a decimal score and feedback, patches the cached detail, updates the averages', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    const detail = await settled(() => useAssessment(QUIZ));
    const h = await renderHook(() => useSetScore(QUIZ), detail.client);
    let res: { updatedAssessmentAvg?: number | null; updatedStudentTermAvg?: number | null } = {};
    await act(async () => {
      res = await h.current().mutateAsync({ studentId: OMAR, score: 17.5, isAbsent: false, feedback: '  Neat.  ', editToken: await tokenOf(QUIZ, OMAR) });
    });
    expect(res.updatedStudentTermAvg).toBe(17.8);
    const cached = detail.client.getQueryData<{ scores: { studentId: string; score: number | null; feedback: string | null }[] }>(
      qk.gradebook.assessment(QUIZ),
    )!;
    expect(cached.scores.find(s => s.studentId === OMAR)).toMatchObject({ score: 17.5, feedback: 'Neat.' });
    // Omar sees it on #15 (published work).
    const subject = await api.call(endpoints.grades.subject, { path: { studentId: OMAR, subjectId: 'sub-m' }, query: {} });
    expect(subject.assessments.find(a => a.assessmentId === QUIZ)!.score).toBe(17.5);
  });

  it('absent clears the score (absent ≠ 0); out of range → 422; errors scenario → 409 SCORE_CONFLICT', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    const put = async (body: { score: number | null; isAbsent: boolean; feedback: string | null }) =>
      api.call(endpoints.gradebook.setScore, { path: { id: QUIZ, studentId: OMAR }, body: { ...body, editToken: await tokenOf(QUIZ, OMAR) } });
    const res = await put({ score: 12, isAbsent: true, feedback: null });
    expect(res.updatedStudentTermAvg).toBe(17.9); // the quiz is left out, not counted as 0
    const back = await api.call(endpoints.gradebook.assessment, { path: { id: QUIZ } });
    expect(back.scores.find(s => s.studentId === OMAR)).toMatchObject({ score: null, isAbsent: true });
    await expect(put({ score: 21, isAbsent: false, feedback: null })).rejects.toMatchObject({ status: 422, code: 'SCORE_OUT_OF_RANGE' });
    const token = await tokenOf(QUIZ, OMAR);
    setMockScenario('errors');
    await expect(
      api.call(endpoints.gradebook.setScore, { path: { id: QUIZ, studentId: OMAR }, body: { score: 10, isAbsent: false, feedback: null, editToken: token } }),
    ).rejects.toMatchObject({ status: 409, code: 'SCORE_CONFLICT' });
    setMockScenario(null);
  });
});

describe('usePublishAssessment / useExportAssessment', () => {
  it('no scores → 422; publish notifies Omar and his parents; unpublish moves it to draft', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    const exam = await renderHook(() => usePublishAssessment(EXAM));
    await act(async () => {
      await expect(exam.current().mutateAsync(true)).rejects.toMatchObject({ status: 422, code: 'ASSESSMENT_NO_SCORES' });
    });
    await api.call(endpoints.gradebook.setScore, { path: { id: EXAM, studentId: OMAR }, body: { score: 16, isAbsent: false, feedback: null, editToken: await tokenOf(EXAM, OMAR) } });
    const before = db.notifications.length;
    let queued = 0;
    await act(async () => {
      queued = (await exam.current().mutateAsync(true)).notificationsQueued;
    });
    expect(queued).toBeGreaterThanOrEqual(56);
    const posted = db.notifications.slice(0, db.notifications.length - before);
    expect(posted.map(n => n.userId).sort()).toEqual(['u-1041', ...db.guardianLinks.filter(l => l.studentId === OMAR).map(l => l.parentUserId)].sort());
    const g = await api.call(endpoints.gradebook.forClass, { path: { classId: 'cls-eb9b' }, query: { classCourseId: COURSE } });
    expect(g.publishedCount).toBe(4);
    expect(db.classStats['cls-eb9b'].publishedAssessments).toBe(4);
    const res = await api.call(endpoints.gradebook.publish, { path: { id: EXAM }, body: { publish: false } });
    expect(res).toEqual({ status: 'draft', publishedAt: null, notificationsQueued: 0 });
  });

  it('export returns the CSV itself: a header and one row per student', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    const h = await renderHook(() => useExportAssessment());
    let file = { name: '', text: '' };
    await act(async () => {
      file = await h.current().mutateAsync({ id: QUIZ, fileName: 'EB9 B_Quiz' });
    });
    expect(file.name).toBe('EB9 B_Quiz.csv');
    const lines = file.text.trim().split('\r\n');
    expect(lines[0]).toBe('"Student","Score","Absent","Feedback"');
    expect(lines).toHaveLength(29);
    expect(lines.find(l => l.startsWith('"Omar Haddad"'))).toContain('"18"');
  });
});

describe('edit tokens and the course', () => {
  it('a stale editToken → 409 SCORE_CONFLICT; the new token works; classCourseId is required and checked', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    const stale = await tokenOf(QUIZ, OMAR);
    await api.call(endpoints.gradebook.setScore, { path: { id: QUIZ, studentId: OMAR }, body: { score: 15, isAbsent: false, feedback: null, editToken: stale } });
    await expect(
      api.call(endpoints.gradebook.setScore, { path: { id: QUIZ, studentId: OMAR }, body: { score: 16, isAbsent: false, feedback: null, editToken: stale } }),
    ).rejects.toMatchObject({ status: 409, code: 'SCORE_CONFLICT' });
    await api.call(endpoints.gradebook.setScore, {
      path: { id: QUIZ, studentId: OMAR },
      body: { score: 16, isAbsent: false, feedback: null, editToken: await tokenOf(QUIZ, OMAR) },
    });
    await expect(
      api.call(endpoints.gradebook.forClass, { path: { classId: 'cls-eb9b' }, query: {} as { classCourseId: string } }),
    ).rejects.toMatchObject({ status: 400, code: 'INVALID_FIELDS' });
    await expect(
      api.call(endpoints.gradebook.forClass, { path: { classId: 'cls-eb9b' }, query: { classCourseId: 'cc-cls-eb9b-Ph' } }),
    ).rejects.toMatchObject({ status: 403, code: 'CLASS_NOT_ASSIGNED' });
  });

  it('creating needs the active term (422 ASSESSMENT_ACTIVE_TERM_REQUIRED)', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    const term = db.terms.find(t => t.termId !== db.school.activeTermId)!;
    await expect(
      api.call(endpoints.gradebook.createAssessment, {
        path: { classId: 'cls-eb9b' },
        body: { classCourseId: COURSE, title: 'Old term quiz', type: 'quiz', termId: term.termId, maxScore: 20, weightPct: 5 },
      }),
    ).rejects.toMatchObject({ status: 422, code: 'ASSESSMENT_ACTIVE_TERM_REQUIRED' });
  });
});
