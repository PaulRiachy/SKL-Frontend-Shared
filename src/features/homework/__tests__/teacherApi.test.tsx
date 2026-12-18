// C33: teacher homework endpoints (#31 T, #32, #33, #35–#38) against the mock backend (ADR-041), and that the
// student side follows (a review shows as a mark, a redo as `redo.reason`, a reminder as `reminderSentAt`).
import { api } from '../../../api/client';
import { isAppError } from '../../../api/errors';
import { endpoints } from '../../../api/endpoints';
import { db } from '../../../mocks/db';
import { DEMO_LOGINS } from '../../../mocks/seed/people';
import { setupMockBackend, signInAs } from '../../../mocks/__testutils__/mockApi';

setupMockBackend();

const HW = 'hw-371';
const OMAR = 'stu-1041';
const KARIM = 'stu-9b02';
const NOUR = 'stu-9b04';

async function failure(p: Promise<unknown>) {
  try {
    await p;
  } catch (e) {
    if (isAppError(e)) {
      return e;
    }
    throw e;
  }
  throw new Error('expected an error');
}

describe('teacher homework', () => {
  beforeEach(async () => {
    await signInAs(DEMO_LOGINS.teacher);
  });

  it('#32 lists the class homework for the teacher’s subject, newest first, with the roster counts', async () => {
    const res = await api.call(endpoints.homework.forClass, { path: { classId: 'cls-eb9b' } });
    expect(res.items.map(i => i.id)).toEqual(['hw-418', 'hw-412', HW]);
    expect(res.items.find(i => i.id === HW)).toMatchObject({ totalStudents: 28, submittedCount: 7, markedCount: 4, maxMark: 10 });
  });

  it('403 CLASS_NOT_ASSIGNED for a class the teacher does not teach', async () => {
    const e = await failure(api.call(endpoints.homework.forClass, { path: { classId: 'cls-eb6a' } }));
    expect([e.status, e.code]).toEqual([403, 'CLASS_NOT_ASSIGNED']);
  });

  it('#31 T gives the counts and one row per student', async () => {
    const d = await api.call(endpoints.homework.teacherDetail, { path: { homeworkId: HW } });
    expect(d).toMatchObject({ totalStudents: 28, submittedCount: 7, lateCount: 2, notSubmittedCount: 21, markedCount: 4 });
    expect(d.students).toHaveLength(28);
    expect(d.students.find(s => s.studentId === OMAR)).toMatchObject({ status: 'marked', mark: 9 });
    expect(d.students.find(s => s.studentId === NOUR)).toMatchObject({ status: 'missing', mark: null });
  });

  it('#33 creates a homework (201, shown to the class); 422 with field errors', async () => {
    const created = await api.call(endpoints.homework.create, {
      body: { classId: 'cls-eb9b', subjectId: 'subj-M', title: ' Quadratics ', instructions: 'p. 90', dueDate: '2026-11-25', maxMark: 20 },
    });
    expect(created).toMatchObject({ title: 'Quadratics', dueDate: '2026-11-25', maxMark: 20, subjectId: 'subj-M', attachments: [], status: 'todo' });
    const list = await api.call(endpoints.homework.forClass, { path: { classId: 'cls-eb9b' } });
    expect(list.items.some(i => i.id === created.homeworkId)).toBe(true);
    const e = await failure(api.call(endpoints.homework.create, { body: { classId: 'cls-eb9b', subjectId: 'subj-M', title: '', instructions: '', dueDate: 'x', maxMark: 0 } }));
    expect(e.status).toBe(422);
    expect(Object.keys(e.errors ?? {}).sort()).toEqual(['dueDate', 'maxMark', 'title']);
    const noSubject = await failure(api.call(endpoints.homework.create, { body: { classId: 'cls-eb9b', title: 'x', instructions: '', dueDate: '2026-11-25', maxMark: 5 } as never }));
    expect([noSubject.status, Object.keys(noSubject.errors ?? {})]).toEqual([422, ['subjectId']]);
    const other = await failure(api.call(endpoints.homework.create, { body: { classId: 'cls-eb9b', subjectId: 'subj-Ph', title: 'x', instructions: '', dueDate: '2026-11-25', maxMark: 5 } }));
    expect([other.status, other.code]).toEqual([403, 'CLASS_NOT_ASSIGNED']);
  });

  it('delete: a homework nobody handed in goes (204); one with hand-ins is refused (409)', async () => {
    const created = await api.call(endpoints.homework.create, {
      body: { classId: 'cls-eb9b', subjectId: 'subj-M', title: 'Temp', instructions: '', dueDate: '2026-11-25', maxMark: 5 },
    });
    await api.call(endpoints.homework.delete, { path: { homeworkId: created.homeworkId } });
    const list = await api.call(endpoints.homework.forClass, { path: { classId: 'cls-eb9b' } });
    expect(list.items.some(i => i.id === created.homeworkId)).toBe(false);
    const has = await failure(api.call(endpoints.homework.delete, { path: { homeworkId: HW } }));
    expect([has.status, has.code]).toEqual([409, 'HOMEWORK_HAS_SUBMISSIONS']);
  });

  it('#35 + #36: review marks the hand-in; 422 above the maximum; the student sees the mark', async () => {
    const before = await api.call(endpoints.homework.studentSubmission, { path: { homeworkId: HW, studentId: KARIM } });
    expect(before).toMatchObject({ status: 'submitted', mark: null, maxMark: 10 });
    expect(before.files).toHaveLength(1);
    const over = await failure(api.call(endpoints.homework.review, { path: { submissionId: before.submissionId! }, body: { mark: 11, feedback: '' } }));
    expect([over.status, over.code]).toEqual([422, 'SCORE_OUT_OF_RANGE']);
    const res = await api.call(endpoints.homework.review, { path: { submissionId: before.submissionId! }, body: { mark: 7.5, feedback: 'Show your steps' } });
    expect(res.status).toBe('marked');
    expect(db.homeworkState[HW][KARIM]).toMatchObject({ status: 'marked', score: 7.5, feedback: 'Show your steps' });
  });

  it('#37 redo: archived into the history, the student is back to missing with the reason', async () => {
    const sub = await api.call(endpoints.homework.studentSubmission, { path: { homeworkId: HW, studentId: 'stu-9b06' } });
    await api.call(endpoints.homework.requestRedo, { path: { submissionId: sub.submissionId! }, body: { reason: 'Photo is blurred' } });
    const after = await api.call(endpoints.homework.studentSubmission, { path: { homeworkId: HW, studentId: 'stu-9b06' } });
    expect(after).toMatchObject({ status: 'missing', submissionId: null });
    expect(after.history).toHaveLength(1);
    expect(after.history[0]).toMatchObject({ submissionId: sub.submissionId, redoReason: 'Photo is blurred' });
    const again = await failure(api.call(endpoints.homework.requestRedo, { path: { submissionId: sub.submissionId! }, body: { reason: 'x' } }));
    expect(again.status).toBe(404);
  });

  it('#38 remind: everyone pending, or the named students; 409 when nobody is pending', async () => {
    const one = await api.call(endpoints.homework.remind, { path: { homeworkId: HW }, body: { studentIds: [NOUR], notifyStudent: true, notifyParent: true } });
    expect(one.studentCount).toBe(1);
    expect(db.homeworkState[HW][NOUR].reminderSentAt).toBeDefined();
    const all = await api.call(endpoints.homework.remind, { path: { homeworkId: HW }, body: { notifyStudent: true, notifyParent: true } });
    expect(all.studentCount).toBe(21);
    const handedIn = await failure(
      api.call(endpoints.homework.remind, { path: { homeworkId: HW }, body: { studentIds: [OMAR], notifyStudent: true, notifyParent: true } }),
    );
    expect([handedIn.status, handedIn.code]).toEqual([409, 'NONE_PENDING']);
  });
});
