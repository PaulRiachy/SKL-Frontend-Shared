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
    expect(made).toMatchObject({ status: 'draft' });
    expect((await api.call(endpoints.exams.detail, { path: { id: made.id } }))).toMatchObject({ className: 'EB9 B', title: 'Mock exam' });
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

  it('C44 edit: a draft only (409 otherwise), term fixed (400), files replace both; detail shows the review', async () => {
    const me = await signInAs(DEMO_LOGINS.teacher);
    const path = { id: 'texam-3' };
    const body = { ...draft, title: 'Edited', type: 'mixed', questionCount: 12 } as const;
    await expect(api.call(endpoints.exams.update, { path, body })).resolves.toEqual({ id: 'texam-3', status: 'draft' });
    const d = await api.call(endpoints.exams.detail, { path });
    expect(d).toMatchObject({ title: 'Edited', questionCount: 12, reviewedAt: null });
    expect(d.files).toHaveLength(2);
    expect((await failure(api.call(endpoints.exams.update, { path, body: { ...body, termId: 'term-2' } })))?.status).toBe(400);
    expect((await failure(api.call(endpoints.exams.update, { path: { id: 'texam-2' }, body })))?.status).toBe(409);
    expect((await failure(api.call(endpoints.exams.update, { path, body: { ...body, fileIds: ['a', 'a'] } })))?.status).toBe(422);
    await api.call(endpoints.exams.update, { path, body: { ...body, fileIds: [addFile(me.user.id, 'examPaper'), addFile(me.user.id, 'answerKey')] } });
    expect((await api.call(endpoints.exams.detail, { path })).files.map(f => f.fileId)[0]).toMatch(/^file-test-/);
    expect(await api.call(endpoints.exams.detail, { path: { id: 'texam-2' } })).toMatchObject({ reviewApproved: false, rejectionReason: 'Question 4 has two correct answers.' });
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

describe('invigilation (#57–#61, #58, C44 swaps)', () => {
  it('lists the paper task and the duties by date', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    const res = await api.call(endpoints.invigilation.mine);
    expect(res.paperTasks[0]).toMatchObject({ status: 'pending', reviewer: 'Mrs. Nada Frem' });
    expect(res.paperTasks[1]).toMatchObject({ status: 'rejected', rejectionReason: 'The answer key is missing question 6.' });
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

  it('re-uploads a rejected paper, which clears the reason; the same file twice is 422', async () => {
    const me = await signInAs(DEMO_LOGINS.teacher);
    const path = { itemId: 'ex-s1pc' };
    const one = addFile(me.user.id, 'examPaper');
    expect((await failure(api.call(endpoints.exams.uploadPaper, { path, body: { paperFileId: one, answerKeyFileId: one } })))?.status).toBe(422);
    await api.call(endpoints.exams.uploadPaper, { path, body: { paperFileId: one, answerKeyFileId: addFile(me.user.id, 'answerKey') } });
    expect((await api.call(endpoints.invigilation.mine)).paperTasks[1]).toMatchObject({ status: 'awaitingReview', rejectionReason: null });
  });

  it('swap: duty for duty; candidates list duties; request, edit (revision 2), and a second request is 409', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    const path = { dutyId: 'duty-1' };
    const { items } = await api.call(endpoints.invigilation.swapCandidates, { path });
    expect(items.some(i => i.teacherId === 'u-301' || i.name === 'Ms. Lara Zein')).toBe(false);
    expect(items.find(i => i.teacherId === 'u-302')?.duties.map(d => d.dutyId)).toEqual(['duty-5']); // duty-4 is held by the incoming request
    const body = { replacementTeacherId: 'u-302', replacementDutyId: 'duty-5', reason: 'Medical appointment' };
    const made = await api.call(endpoints.invigilation.requestSwap, { path, body });
    expect(made).toMatchObject({ status: 'pending', revision: 1, colleagueApproval: 'pending', coordinatorApproval: 'pending' });
    expect(made.replacementDuty).toMatchObject({ dutyId: 'duty-5', room: 'Hall B' });
    expect((await failure(api.call(endpoints.invigilation.requestSwap, { path, body })))?.status).toBe(409);
    const edited = await api.call(endpoints.invigilation.updateSwap, { path: { id: made.id }, body: { replacementTeacherId: 'u-303', replacementDutyId: 'duty-6', reason: 'Other' } });
    expect(edited).toMatchObject({ reason: 'Other', revision: 2 });
    expect((await api.call(endpoints.invigilation.mine)).duties[0].swap?.id).toBe(made.id);
    expect((await failure(api.call(endpoints.invigilation.requestSwap, { path: { dutyId: 'duty-2' }, body: { ...body, reason: '' } })))?.status).toBe(422);
    expect((await failure(api.call(endpoints.invigilation.requestSwap, { path: { dutyId: 'duty-2' }, body: { ...body, replacementDutyId: 'duty-6' } })))?.status).toBe(422); // duty-6 is not u-302's
  });

  it('lists incoming and outgoing; a colleague accepts with the right revision, a stale one is 409, a refusal closes it', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    const lists = await api.call(endpoints.invigilation.mySwaps);
    expect(lists.incoming.map(s => s.id)).toEqual(['swap-in-1']);
    expect(lists.outgoing).toEqual([]);
    const path = { id: 'swap-in-1' };
    expect((await failure(api.call(endpoints.invigilation.decideSwap, { path, body: { approved: true, revision: 7 } })))?.status).toBe(409);
    const ok = await api.call(endpoints.invigilation.decideSwap, { path, body: { approved: true, revision: 1 } });
    expect(ok).toMatchObject({ status: 'pending', colleagueApproval: 'approved', coordinatorApproval: 'pending' });
    expect((await failure(api.call(endpoints.invigilation.cancelSwap, { path })))?.status).toBe(403);
    db.swaps[0].colleagueApproval = 'pending';
    const no = await api.call(endpoints.invigilation.decideSwap, { path, body: { approved: false, revision: 1 } });
    expect(no).toMatchObject({ status: 'rejected', colleagueApproval: 'rejected' });
    expect((await failure(api.call(endpoints.invigilation.decideSwap, { path, body: { approved: true, revision: 1 } })))?.status).toBe(409);
  });

  it('the owner cancels a pending request, which frees the duty; others get 404 and no colleague decision', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    const made = await api.call(endpoints.invigilation.requestSwap, {
      path: { dutyId: 'duty-1' },
      body: { replacementTeacherId: 'u-302', replacementDutyId: 'duty-5', reason: 'Trip' },
    });
    expect((await failure(api.call(endpoints.invigilation.decideSwap, { path: { id: made.id }, body: { approved: true, revision: 1 } })))?.status).toBe(403);
    await expect(api.call(endpoints.invigilation.cancelSwap, { path: { id: made.id } })).resolves.toMatchObject({ status: 'cancelled' });
    expect((await failure(api.call(endpoints.invigilation.cancelSwap, { path: { id: made.id } })))?.status).toBe(409);
    expect((await api.call(endpoints.invigilation.mine)).duties[0].swap).toBeNull();
    await signInAs('s.daccache@alarz.edu.lb');
    expect((await failure(api.call(endpoints.invigilation.swapDetail, { path: { id: made.id } })))?.status).toBe(404);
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
