// C37: §6k teacher exams + invigilation, §6s reports and §6t support against the mock backend.
import { api } from '../../api/client';
import { endpoints } from '../../api/endpoints';
import { isAppError } from '../../api/errors';
import { db } from '../db';
import { DEMO_LOGINS } from '../seed/people';
import { setupMockBackend, signInAs } from '../__testutils__/mockApi';
import { userStorage } from '../../store/mmkv';

setupMockBackend();
beforeEach(() => userStorage.clearAll());

const failure = async (p: Promise<unknown>) => {
  try {
    await p;
  } catch (e) {
    return isAppError(e) ? e : undefined;
  }
  return undefined;
};
const addFile = (ownerId: string, purpose: string) => {
  const fileId = `file-test-${db.files.length}`;
  db.files.push({ fileId, ownerId, purpose, uri: 'file:///x.pdf', name: 'x.pdf', contentType: 'application/pdf', sizeBytes: 1000 } as (typeof db.files)[number]);
  return fileId;
};
const draft = { classId: 'cls-eb9b', title: 'Mock exam', type: 'mcq', questionCount: 10, termId: 'term-1' } as const;

describe('exams (#62–#67)', () => {
  it('lists the teacher’s exams with class names, newest first', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    const { items } = await api.call(endpoints.exams.list);
    expect(items.map(i => i.id)).toEqual(['texam-3', 'texam-2', 'texam-1']);
    expect(items.find(i => i.id === 'texam-2')).toMatchObject({ className: 'EB9 A', type: 'mcq', status: 'published' });
  });

  it('a student is refused', async () => {
    await signInAs(DEMO_LOGINS.student);
    expect((await failure(api.call(endpoints.exams.list)))?.status).toBe(403);
  });

  it('create: 201 draft; 422 per field; 403 for a class they do not teach', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    const made = await api.call(endpoints.exams.create, { body: draft });
    expect(made).toMatchObject({ status: 'draft', className: 'EB9 B', title: 'Mock exam' });
    const bad = await failure(api.call(endpoints.exams.create, { body: { ...draft, title: ' ', questionCount: 0 } }));
    expect(bad?.status).toBe(422);
    expect((await failure(api.call(endpoints.exams.create, { body: { ...draft, classId: 'cls-eb6a' } })))?.status).toBe(403);
  });

  it('publish: 422 without document, then ok with files; 409 once published', async () => {
    const me = await signInAs(DEMO_LOGINS.teacher);
    const made = await api.call(endpoints.exams.create, { body: draft });
    expect((await failure(api.call(endpoints.exams.publish, { path: { id: made.id } })))?.status).toBe(422);
    const ok = await api.call(endpoints.exams.create, {
      body: { ...draft, fileIds: [addFile(me.user.id, 'examPaper'), addFile(me.user.id, 'answerKey')] },
    });
    await expect(api.call(endpoints.exams.publish, { path: { id: ok.id } })).resolves.toEqual({ status: 'published' });
    expect((await failure(api.call(endpoints.exams.publish, { path: { id: ok.id } })))?.status).toBe(409);
    expect((await api.call(endpoints.exams.detail, { path: { id: ok.id } })).status).toBe('published');
  });

  it('autoGrade: MCQ and published only; submissions are empty (O-1)', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    expect((await failure(api.call(endpoints.exams.autoGrade, { path: { id: 'texam-3' } })))?.status).toBe(422);
    await expect(api.call(endpoints.exams.autoGrade, { path: { id: 'texam-2' } })).resolves.toEqual({ status: 'graded' });
    await expect(api.call(endpoints.exams.submissions, { path: { id: 'texam-2' } })).resolves.toEqual({ submissions: [] });
  });

  it('another teacher’s exam is 404', async () => {
    await signInAs('b.itani@alarz.edu.lb');
    expect((await failure(api.call(endpoints.exams.detail, { path: { id: 'texam-2' } })))?.status).toBe(404);
  });
});

describe('invigilation (#57–#61, #58)', () => {
  it('lists the paper task and the duties by date', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    const res = await api.call(endpoints.invigilation.mine);
    expect(res.paperTasks[0]).toMatchObject({ status: 'toUpload', reviewer: 'Mrs. Nada Frem' });
    expect(res.duties.map(d => d.dutyId)).toEqual(['duty-1', 'duty-2', 'duty-3']);
    expect(res.duties[0].swap).toBeNull();
  });

  it('uploads the paper once (201, then 409) and needs both files (422)', async () => {
    const me = await signInAs(DEMO_LOGINS.teacher);
    const path = { itemId: 'ex-meb9' };
    expect((await failure(api.call(endpoints.exams.uploadPaper, { path, body: { paperFileId: 'x', answerKeyFileId: 'y' } })))?.status).toBe(422);
    const body = { paperFileId: addFile(me.user.id, 'examPaper'), answerKeyFileId: addFile(me.user.id, 'answerKey') };
    await expect(api.call(endpoints.exams.uploadPaper, { path, body })).resolves.toEqual({ status: 'awaitingReview' });
    expect((await failure(api.call(endpoints.exams.uploadPaper, { path, body })))?.status).toBe(409);
    expect((await api.call(endpoints.invigilation.mine)).paperTasks[0].status).toBe('awaitingReview');
  });

  it('swap: candidates exclude me and the co-invigilator; request, edit, and a second request is 409', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    const path = { dutyId: 'duty-1' };
    const { items } = await api.call(endpoints.invigilation.swapCandidates, { path });
    expect(items.some(i => i.teacherId === 'u-301' || i.name === 'Ms. Lara Zein')).toBe(false);
    const body = { replacementTeacherId: 'u-302', reason: 'Medical appointment' };
    const made = await api.call(endpoints.invigilation.requestSwap, { path, body });
    expect(made).toMatchObject({ status: 'pending', colleagueApproval: 'pending', coordinatorApproval: 'pending' });
    expect((await failure(api.call(endpoints.invigilation.requestSwap, { path, body })))?.status).toBe(409);
    const edited = await api.call(endpoints.invigilation.updateSwap, { path: { id: made.id }, body: { ...body, reason: 'Other' } });
    expect(edited.reason).toBe('Other');
    expect((await api.call(endpoints.invigilation.mine)).duties[0].swap?.id).toBe(made.id);
    expect((await failure(api.call(endpoints.invigilation.requestSwap, { path: { dutyId: 'duty-2' }, body: { ...body, reason: '' } })))?.status).toBe(422);
  });
});

describe('reports (#109 #110) and support (#112)', () => {
  it('reports cover the teacher’s classes; one class filters; others are 403', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    const all = await api.call(endpoints.reports.teacher);
    expect(all.attendanceByClass.map(a => a.className).sort()).toEqual(['EB9 A', 'EB9 B', 'S1 B']);
    expect(all.gradeDistribution.map(g => g.label)).toEqual(['16–20', '14–16', '12–14', '10–12', '<10']);
    const one = await api.call(endpoints.reports.teacher, { query: { classId: 'cls-eb9b' } });
    expect(one.studentPerformance).toHaveLength(28);
    expect(one.gradeDistribution.reduce((n, g) => n + g.count, 0)).toBe(28);
    expect(one.studentPerformance[0].rank).toBe(1);
    expect((await failure(api.call(endpoints.reports.teacher, { query: { classId: 'cls-eb6a' } })))?.status).toBe(403);
    expect((await api.call(endpoints.reports.export, { query: { classId: 'cls-eb9b' } })).name).toContain('EB9B');
  });

  it('support: 201 open, 422 fields, 429 on the 4th in an hour, teachers only', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    const body = { category: 'technical', subject: 'Roll call', text: 'It froze' } as const;
    await expect(api.call(endpoints.help.contactSupport, { body })).resolves.toMatchObject({ status: 'open' });
    expect((await failure(api.call(endpoints.help.contactSupport, { body: { ...body, subject: ' ' } })))?.status).toBe(422);
    await api.call(endpoints.help.contactSupport, { body });
    await api.call(endpoints.help.contactSupport, { body });
    expect((await failure(api.call(endpoints.help.contactSupport, { body })))?.status).toBe(429);
    await signInAs(DEMO_LOGINS.student);
    expect((await failure(api.call(endpoints.help.contactSupport, { body })))?.status).toBe(403);
  });
});
