// C16: §6h homework hooks and handlers against the mock backend (spec #30 #31 #34, spec-screens #12 #13).
import { act } from 'react-test-renderer';
import { api } from '../../../api/client';
import { endpoints } from '../../../api/endpoints';
import type { LocalFile } from '../../../api/files';
import { mockClock } from '../../../mocks/clock';
import { db } from '../../../mocks/db';
import { DEMO_LOGINS } from '../../../mocks/seed/people';
import { renderHook, setupMockBackend, signInAs, waitFor } from '../../../mocks/__testutils__/mockApi';
import { setMockScenario } from '../../../mocks/scenarios';
import { useHandIn, useHomeworkDetail, useStudentHomework } from '../api';

// Node's FormData can't carry RN's { uri, name, type } descriptor: send the upload as RN would (getParts).
jest.mock('../../../api/files', () => {
  const actual = jest.requireActual('../../../api/files');
  const { api: client } = jest.requireActual('../../../api/client');
  const { endpoints: registry } = jest.requireActual('../../../api/endpoints');
  return {
    ...actual,
    uploadFile: jest.fn((file: LocalFile, purpose: string) =>
      client.call(registry.files.upload, {
        body: {
          getParts: () => [
            { fieldName: 'file', uri: file.uri, name: file.name, type: file.type },
            { fieldName: 'purpose', string: purpose },
          ],
        },
      }),
    ),
  };
});

setupMockBackend();

const photo: LocalFile = { uri: 'file:///work.jpg', name: 'work.jpg', type: 'image/jpeg', sizeBytes: 900_000 };

async function settled<T extends { isSuccess: boolean; isError: boolean }>(hook: () => T) {
  const h = await renderHook(hook);
  await waitFor(() => expect(h.current().isSuccess || h.current().isError).toBe(true));
  return h;
}

describe('useStudentHomework', () => {
  it('student: the term with server statuses, counts, marks and the redo reason', async () => {
    await signInAs(DEMO_LOGINS.student);
    const h = await settled(() => useStudentHomework('stu-1041'));
    const list = h.current().data!;
    expect(list.counts).toEqual({ todo: 2, missing: 1, submitted: 0, marked: 3 });
    expect(list.items.map(i => [i.homeworkId, i.status])).toEqual([
      ['hw-366', 'missing'],
      ['hw-371', 'marked'],
      ['hw-369', 'marked'],
      ['hw-368', 'marked'],
      ['hw-412', 'todo'],
      ['hw-418', 'todo'],
    ]);
    expect(list.items[0]).toEqual({
      homeworkId: 'hw-366',
      title: "Map exercise — Lebanon's regions",
      subject: expect.any(String),
      teacher: 'Ms. Salameh',
      teacherUserId: 'u-307',
      dueAt: '2026-11-10T05:40:00Z',
      status: 'missing',
      reminderSentAt: '2026-11-11T15:00:00Z',
      submittedAt: null,
      late: null,
      score: null,
      maxScore: null,
      feedback: null,
      feedbackBy: null,
      redo: null,
    });
    expect(list.items.find(i => i.homeworkId === 'hw-368')).toMatchObject({
      late: true,
      score: 14,
      maxScore: 20,
      feedback: 'Bon travail, mais attention aux accords.',
      feedbackBy: 'Mr. Daccache',
      submittedAt: '2026-11-14T16:20:00Z',
    });
    expect(list.items.find(i => i.homeworkId === 'hw-412')?.redo?.reason).toMatch(/all six problems/);
  });

  it('parent: a linked child only (403 NOT_LINKED otherwise); the empty scenario', async () => {
    await signInAs(DEMO_LOGINS.parent);
    const ok = await settled(() => useStudentHomework('stu-1041'));
    expect(ok.current().data?.items).toHaveLength(6);
    await expect(
      api.call(endpoints.homework.forStudent, { path: { studentId: 'stu-9999' }, query: {} }),
    ).rejects.toMatchObject({ status: 403 });
    setMockScenario('empty');
    await expect(api.call(endpoints.homework.forStudent, { path: { studentId: 'stu-1041' }, query: {} })).resolves.toEqual({
      counts: { todo: 0, missing: 0, submitted: 0, marked: 0 },
      items: [],
    });
  });

  it('the CASE rule: a to-do turns missing once its due time has passed', async () => {
    mockClock.set('2026-11-18T06:00:00Z');
    await signInAs(DEMO_LOGINS.student);
    const h = await settled(() => useStudentHomework('stu-1041'));
    expect(h.current().data!.items.find(i => i.homeworkId === 'hw-412')?.status).toBe('missing');
  });
});

describe('useHomeworkDetail', () => {
  it('student: instructions, the hand-in, mark and feedback', async () => {
    await signInAs(DEMO_LOGINS.student);
    const h = await settled(() => useHomeworkDetail('hw-371'));
    expect(h.current().data).toMatchObject({
      homeworkId: 'hw-371',
      dueDate: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
      attachments: [],
      teacher: 'Ms. Khoury',
      status: 'marked',
      instructions: expect.stringMatching(/^Exercises 1–12 p\.84/),
      submission: {
        submissionId: 'sub-371-1041',
        late: false,
        score: 9,
        feedback: expect.stringMatching(/^Very clean work/),
        files: [{ fileId: 'fil-hw371', contentType: 'image/jpeg' }],
      },
      maxMark: 10,
    });
    // Empty values are left out, like the backend (ADR-047).
    expect(h.current().data).not.toHaveProperty('redo');
    expect(h.current().data).not.toHaveProperty('mark');
    // The hand-in file opens through GET /files/{id}.
    await expect(api.call(endpoints.files.get, { path: { fileId: 'fil-hw371' } })).resolves.toMatchObject({ contentType: 'image/jpeg' });
  });

  it('lists the teacher\'s attachments and opens them like any class file', async () => {
    await signInAs(DEMO_LOGINS.student);
    const h = await settled(() => useHomeworkDetail('hw-412'));
    expect(h.current().data?.attachments).toEqual([
      { fileId: 'fil-hw412-sheet', name: 'thales_worksheet.pdf', contentType: 'application/pdf', sizeBytes: expect.any(Number) },
    ]);
    await expect(api.call(endpoints.files.get, { path: { fileId: 'fil-hw412-sheet' } })).resolves.toMatchObject({ contentType: 'application/pdf' });
  });

  it('parent passes the child; another student → 403, unknown → 404', async () => {
    await signInAs(DEMO_LOGINS.parent);
    const h = await settled(() => useHomeworkDetail('hw-366', 'stu-1041'));
    expect(h.current().data).toMatchObject({ status: 'missing', maxMark: 20 });
    expect(h.current().data).not.toHaveProperty('submission');
    await expect(api.call(endpoints.homework.detail, { path: { homeworkId: 'hw-366' }, query: {} })).rejects.toMatchObject({ status: 400 });
    await expect(api.call(endpoints.homework.detail, { path: { homeworkId: 'hw-366' }, query: { studentId: 'stu-3188' } })).rejects.toMatchObject({
      status: 403,
    });
    await expect(api.call(endpoints.homework.detail, { path: { homeworkId: 'hw-0' }, query: { studentId: 'stu-1041' } })).rejects.toMatchObject({
      status: 404,
    });
  });
});

describe('useHandIn', () => {
  it('uploads, hands in once (on time), refreshes the list; a second hand-in is 409 ALREADY_SUBMITTED', async () => {
    await signInAs(DEMO_LOGINS.student);
    const h = await renderHook(() => ({ list: useStudentHomework('stu-1041'), handIn: useHandIn('hw-418') }));
    await waitFor(() => expect(h.current().list.isSuccess).toBe(true));
    await act(async () => {
      await expect(h.current().handIn.mutateAsync({ files: [photo], idempotencyKey: 'k-1' })).resolves.toEqual({
        submissionId: expect.any(String),
        status: 'submitted',
        late: false,
        submittedAt: '2026-11-16T07:41:00.000Z',
      });
    });
    await waitFor(() => expect(h.current().list.data?.counts).toEqual({ todo: 1, missing: 1, submitted: 1, marked: 3 }));
    expect(h.current().handIn.progress.phase).toBe('idle');
    const sub = db.homeworkState['hw-418']['stu-1041'];
    expect(db.files.find(f => f.fileId === sub.files![0].fileId)).toMatchObject({ purpose: 'submission', studentIds: ['stu-1041'] });

    await act(async () => {
      await expect(h.current().handIn.mutateAsync({ files: [photo], idempotencyKey: 'k-2' })).rejects.toMatchObject({
        status: 409,
        code: 'ALREADY_SUBMITTED',
      });
    });
  });

  it('the same Idempotency-Key replays the first answer (no double hand-in)', async () => {
    await signInAs(DEMO_LOGINS.student);
    const up = await api.call(endpoints.files.upload, {
      body: { getParts: () => [{ fieldName: 'file', uri: 'file:///a.pdf', name: 'a.pdf', type: 'application/pdf' }, { fieldName: 'purpose', string: 'submission' }] } as never,
    });
    const send = () => api.call(endpoints.homework.handIn, { path: { homeworkId: 'hw-412' }, body: { fileIds: [up.fileId] }, idempotencyKey: 'same' });
    const first = await send();
    await expect(send()).resolves.toEqual(first);
    // The redo is cleared by the new hand-in.
    const detail = await api.call(endpoints.homework.detail, { path: { homeworkId: 'hw-412' }, query: {} });
    expect(detail).toMatchObject({ status: 'submitted', submission: { submissionId: first.submissionId } });
    expect(detail).not.toHaveProperty('redo');
  });

  it('one hand-in can carry several files (pages)', async () => {
    await signInAs(DEMO_LOGINS.student);
    const h = await renderHook(() => useHandIn('hw-418'));
    const pdf: LocalFile = { uri: 'file:///p2.pdf', name: 'p2.pdf', type: 'application/pdf', sizeBytes: 300_000 };
    await act(async () => {
      await h.current().mutateAsync({ files: [photo, pdf], idempotencyKey: 'k-two' });
    });
    expect(db.homeworkState['hw-418']['stu-1041'].files?.map(f => f.name)).toEqual(['work.jpg', 'p2.pdf']);
    const detail = await api.call(endpoints.homework.detail, { path: { homeworkId: 'hw-418' }, query: {} });
    expect(detail.submission?.files).toHaveLength(2);
  });

  it('late work is accepted and flagged; bad bodies are 400', async () => {
    await signInAs(DEMO_LOGINS.student);
    const h = await renderHook(() => useHandIn('hw-366'));
    await act(async () => {
      await expect(h.current().mutateAsync({ files: [photo], idempotencyKey: 'k-late' })).resolves.toMatchObject({ late: true });
    });
    await expect(api.call(endpoints.homework.handIn, { path: { homeworkId: 'hw-418' }, body: { fileIds: [] } })).rejects.toMatchObject({ status: 400 });
    await expect(api.call(endpoints.homework.handIn, { path: { homeworkId: 'hw-418' }, body: { fileIds: ['fil-sig-v1'] } })).rejects.toMatchObject({
      status: 400,
    });
  });

  it('parents cannot hand in (403)', async () => {
    await signInAs(DEMO_LOGINS.parent);
    await expect(api.call(endpoints.homework.handIn, { path: { homeworkId: 'hw-418' }, body: { fileIds: ['x'] } })).rejects.toMatchObject({ status: 403 });
  });
});
