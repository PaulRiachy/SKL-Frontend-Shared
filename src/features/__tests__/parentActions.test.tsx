// C25: the parent's signing and reply hooks against the mock backend (spec #73 #71 #52 #90 #91): what they store,
// what Home and the badges show afterwards, retries, and each documented error.
import { act } from 'react-test-renderer';
import { api } from '../../api/client';
import { endpoints } from '../../api/endpoints';
import { uploadFile, type LocalFile } from '../../api/files';
import { db } from '../../mocks/db';
import { DEMO_LOGINS } from '../../mocks/seed/people';
import { setMockScenario } from '../../mocks/scenarios';
import { renderHook, setupMockBackend, signInAs, waitFor } from '../../mocks/__testutils__/mockApi';
import { useSignAgenda } from '../agenda/api';
import { useExcuse } from '../attendance/api';
import { useAcknowledgeNote, useReplyToNote } from '../conduct/api';
import { useAcknowledgeReportCard } from '../reportCards/api';

jest.mock('../../api/files', () => require('../../mocks/__testutils__/rnUpload').filesMock());

setupMockBackend();

const OMAR = 'stu-1041';
const MAYA = 'stu-3188';
const png = (n = 1): LocalFile => ({ uri: `file:///cache/sig-${n}.png`, name: 'signature.png', type: 'image/png', sizeBytes: 9000 });
const upload = uploadFile as jest.Mock;

beforeEach(() => upload.mockClear());

const badges = (studentId: string) => api.call(endpoints.config.badges, { query: { studentId } });
const home = (studentId: string) => api.call(endpoints.home.student, { path: { studentId } });
const agenda = (studentId: string, weekOf: string) =>
  api.call(endpoints.agenda.forStudent, { path: { studentId }, query: { weekOf } });

/** Runs a mutation and returns its result or its error. */
async function run<V, R>(h: { current: () => { mutateAsync: (v: V) => Promise<R> } }, vars: V): Promise<{ data?: R; error?: any }> {
  let out: { data?: R; error?: unknown } = {};
  await act(async () => {
    out = await h.current().mutateAsync(vars).then(data => ({ data }), error => ({ error }));
  });
  return out;
}

const sign = (dates: string[], signature = async () => png()) => ({ dates, signature, signerName: ' Fadi Haddad ' });

describe('useSignAgenda (#73)', () => {
  it('signs one day: the page, the Home card and the badge follow', async () => {
    await signInAs(DEMO_LOGINS.parent);
    const onSuccess = jest.fn();
    const h = await renderHook(() => useSignAgenda(OMAR, { onSuccess }));
    const { data } = await run(h, { ...sign(['2026-11-13']), noteToTeacher: ' Seen, thank you. ' });
    expect(data).toEqual({ signedDates: ['2026-11-13'], signedAt: expect.stringMatching(/Z$/), remainingUnsignedCount: 0 });
    expect(onSuccess).toHaveBeenCalledTimes(1);
    expect(upload).toHaveBeenCalledWith(png(), 'signature');

    const week = await agenda(OMAR, '2026-11-13');
    expect(week.unsignedDates).toEqual([]);
    expect(week.days[4]).toMatchObject({ status: 'signed', signature: { signer: 'Fadi Haddad', note: 'Seen, thank you.' } });
    expect(await badges(OMAR)).toMatchObject({ agendaUnsigned: 0 });
    const page = await home(OMAR);
    expect(page.cards.find(c => c.type === 'agenda')).toMatchObject({ lastUnsigned: null });
    expect(page.forChild?.some(i => i.type === 'agendaUnsigned')).toBe(false);
  });

  it('the student can open the new signature but never sees the note', async () => {
    await signInAs(DEMO_LOGINS.parent);
    const h = await renderHook(() => useSignAgenda(OMAR));
    await run(h, { ...sign(['2026-11-13']), noteToTeacher: 'Private' });
    await signInAs(DEMO_LOGINS.student);
    const { signature } = (await agenda(OMAR, '2026-11-13')).days[4];
    expect(signature?.note).toBeNull();
    expect((await api.call(endpoints.files.get, { path: { fileId: signature!.imageFileId } })).url).toBe(png().uri);
  });

  it('signs several days with one signature', async () => {
    await signInAs(DEMO_LOGINS.parent);
    expect((await agenda(MAYA, '2026-11-13')).unsignedDates).toEqual(['2026-11-12', '2026-11-13']);
    const h = await renderHook(() => useSignAgenda(MAYA));
    const { data } = await run(h, sign(['2026-11-12', '2026-11-13']));
    expect(data).toMatchObject({ signedDates: ['2026-11-12', '2026-11-13'], remainingUnsignedCount: 0 });
    expect(upload).toHaveBeenCalledTimes(1);
  });

  it('a retry after a failure reuses the upload and the key; an edited form gets a new key', async () => {
    await signInAs(DEMO_LOGINS.parent);
    const keys: string[] = [];
    const real = api.call.bind(api);
    const spy = jest.spyOn(api, 'call').mockImplementation(((entry: { id: string }, opts: { idempotencyKey?: string }) => {
      if (entry.id === 'agenda.sign') {
        keys.push(opts.idempotencyKey!);
        if (keys.length <= 2) {
          return Promise.reject(new Error('network'));
        }
      }
      return real(entry as never, opts as never);
    }) as never);
    const h = await renderHook(() => useSignAgenda(OMAR));
    await run(h, sign(['2026-11-13']));
    await run(h, sign(['2026-11-13']));
    const { data } = await run(h, { ...sign(['2026-11-13']), noteToTeacher: 'Edited' });
    spy.mockRestore();
    expect(data?.signedDates).toEqual(['2026-11-13']);
    expect(upload).toHaveBeenCalledTimes(1);
    expect(keys[0]).toBe(keys[1]);
    expect(keys[2]).not.toBe(keys[0]);
  });

  it('409 already signed (nothing is stored), 422 future day, 400 without a name, 403 another family', async () => {
    await signInAs(DEMO_LOGINS.parent);
    const h = await renderHook(() => useSignAgenda(OMAR));
    expect((await run(h, sign(['2026-11-12', '2026-11-13']))).error).toMatchObject({ status: 409, code: 'AGENDA_ALREADY_SIGNED' });
    expect((await agenda(OMAR, '2026-11-13')).unsignedDates).toEqual(['2026-11-13']);
    expect((await run(h, sign(['2026-11-17']))).error).toMatchObject({ status: 422, code: 'NOTHING_TO_SIGN' });
    expect((await run(h, sign(['2026-11-14']))).error).toMatchObject({ status: 422 });
    expect((await run(h, { ...sign(['2026-11-13']), signerName: ' ' })).error).toMatchObject({ status: 400 });
    const other = await renderHook(() => useSignAgenda('stu-9999'));
    expect((await run(other, sign(['2026-11-13']))).error).toMatchObject({ status: 403, code: 'NOT_LINKED' });
  });

  it('errors scenario: the documented 409 reaches the callback', async () => {
    await signInAs(DEMO_LOGINS.parent);
    const onError = jest.fn();
    const h = await renderHook(() => useSignAgenda(OMAR, { onError }));
    upload.mockResolvedValueOnce({ fileId: 'file-x', contentType: 'image/png', sizeKb: 9 });
    setMockScenario('errors');
    await run(h, sign(['2026-11-13']));
    expect(onError).toHaveBeenCalledWith(expect.objectContaining({ code: 'AGENDA_ALREADY_SIGNED' }));
  });
});

describe('useExcuse (#71)', () => {
  const alert = async () =>
    (await api.call(endpoints.attendance.forStudent, { path: { studentId: OMAR } })).pendingAlerts![0];

  it('sends a reason, then can change it with a note and a file', async () => {
    await signInAs(DEMO_LOGINS.parent);
    const h = await renderHook(() => useExcuse('att-8841'));
    expect((await run(h, { reasonCode: 'trafficTransportDelay' as const })).data).toEqual({ attendanceRecordId: 'att-8841', excuseStatus: 'submitted' });
    expect((await alert()).excuseStatus).toBe('submitted');
    expect(upload).not.toHaveBeenCalled();
    const file: LocalFile = { uri: 'file:///note.pdf', name: 'note.pdf', type: 'application/pdf' };
    expect((await run(h, { note: 'Dentist', file })).data).toEqual({ attendanceRecordId: 'att-8841', excuseStatus: 'submitted' });
    expect(upload).toHaveBeenCalledWith(file, 'excuse');
  });

  it('400 with nothing given or a long note, 404 unknown, 409 once reviewed', async () => {
    await signInAs(DEMO_LOGINS.parent);
    const h = await renderHook(() => useExcuse('att-8841'));
    expect((await run(h, { note: '  ' })).error).toMatchObject({ status: 400 });
    expect((await run(h, { note: 'x'.repeat(501) })).error).toMatchObject({ status: 400 });
    const unknown = await renderHook(() => useExcuse('att-0'));
    expect((await run(unknown, { note: 'Hi' })).error).toMatchObject({ status: 404 });
    db.attendance[OMAR]['term-1'].pendingAlerts[0].excuseStatus = 'approved';
    expect((await run(h, { note: 'Hi' })).error).toMatchObject({ status: 409, code: 'EXCUSE_ALREADY_REVIEWED' });
  });
});

describe('useAcknowledgeReportCard (#52)', () => {
  it('signs a released card: the list, the card and the badge follow; a second time is a 409', async () => {
    await signInAs(DEMO_LOGINS.parent);
    const list = () => api.call(endpoints.reportCards.forStudent, { path: { studentId: OMAR } });
    const id = (await list()).items.find(c => !c.acknowledged)!.reportCardId;
    const h = await renderHook(() => useAcknowledgeReportCard(id));
    expect((await run(h, ' Fadi Haddad ')).data).toMatchObject({ acknowledged: true, acknowledgedBy: 'Fadi Haddad' });
    expect((await list()).items.find(c => c.reportCardId === id)).toMatchObject({ acknowledged: true, acknowledgedBy: 'Fadi Haddad' });
    expect((await api.call(endpoints.reportCards.detail, { path: { reportCardId: id } })).acknowledged).toBe(true);
    expect(await badges(OMAR)).toMatchObject({ unackedReportCards: 0 });
    expect((await run(h, 'Fadi Haddad')).error).toMatchObject({ status: 409, code: 'REPORT_CARD_ALREADY_ACKNOWLEDGED' });
  });

  it('422 before release, 403 for a student', async () => {
    await signInAs(DEMO_LOGINS.parent);
    const locked = db.lockedReportCards.find(c => c.studentId === OMAR)!.id;
    const h = await renderHook(() => useAcknowledgeReportCard(locked));
    expect((await run(h, 'Fadi Haddad')).error).toMatchObject({ status: 422, code: 'REPORT_CARD_LOCKED' });
    await signInAs(DEMO_LOGINS.student);
    const s = await renderHook(() => useAcknowledgeReportCard('rc-any'));
    expect((await run(s, 'Omar')).error).toMatchObject({ status: 403 });
  });
});

describe('conduct: acknowledge (#90) and reply (#91)', () => {
  const note = async (id: string) =>
    (await api.call(endpoints.conduct.forStudent, { path: { studentId: OMAR } })).items.find(n => n.id === id);

  it('acknowledges a note, twice without harm; 400 for a positive one', async () => {
    await signInAs(DEMO_LOGINS.parent);
    const h = await renderHook(() => useAcknowledgeNote());
    expect((await run(h, 'cn-803')).error).toBeUndefined();
    expect((await run(h, 'cn-803')).error).toBeUndefined();
    expect((await note('cn-803'))?.acknowledged).toBe(true);
    expect(await badges(OMAR)).toMatchObject({ unackedConductNotes: 1 });
    expect((await run(h, 'cn-805')).error).toMatchObject({ status: 400 });
  });

  it('a reply lands in the chat with the teacher about this child and acknowledges the note', async () => {
    await signInAs(DEMO_LOGINS.parent);
    const h = await renderHook(() => useReplyToNote('cn-802'));
    const { data } = await run(h, ' We will talk to Omar. ');
    expect(await note('cn-802')).toMatchObject({ acknowledged: true, replySent: true });
    const chats = await api.call(endpoints.messaging.conversations, { query: { studentId: OMAR } });
    const chat = chats.items.find(c => c.conversationId === data!.conversationId);
    expect(chat).toMatchObject({ with: { userId: 'u-307' }, about: { studentId: OMAR }, last: { text: 'We will talk to Omar.', isMine: true } });
    const { items } = await api.call(endpoints.messaging.messages, { path: { id: data!.conversationId } });
    expect(items.some(m => m.id === data!.messageId)).toBe(true);
  });

  it('409 for a positive note; the same Idempotency-Key never posts twice', async () => {
    await signInAs(DEMO_LOGINS.parent);
    const positive = await renderHook(() => useReplyToNote('cn-805'));
    expect((await run(positive, 'Thanks')).error).toMatchObject({ status: 409, code: 'NOTE_CLOSED' });
    const send = () => api.call(endpoints.conduct.reply, { path: { id: 'cn-802' }, body: { text: 'Noted.' }, idempotencyKey: 'same' });
    const first = await send();
    expect(await send()).toEqual(first);
    const { items } = await api.call(endpoints.messaging.messages, { path: { id: first.conversationId } });
    expect(items.filter(m => m.text === 'Noted.')).toHaveLength(1);
  });

  it('403 for an office note, 400 empty or too long, 429 in the errors scenario', async () => {
    await signInAs(DEMO_LOGINS.parent);
    const office = await renderHook(() => useReplyToNote('cn-803'));
    expect((await run(office, 'Hello')).error).toMatchObject({ status: 403 });
    const onError = jest.fn();
    const h = await renderHook(() => useReplyToNote('cn-802', { onError }));
    expect((await run(h, ' ')).error).toMatchObject({ status: 400 });
    expect((await run(h, 'x'.repeat(1001))).error).toMatchObject({ status: 400 });
    setMockScenario('errors');
    await run(h, 'Hello');
    await waitFor(() => expect(onError).toHaveBeenLastCalledWith(expect.objectContaining({ status: 429 })));
  });
});
