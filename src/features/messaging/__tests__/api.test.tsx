// C20: §6f messaging hooks and the mock hub against the mock backend (spec #24–#27, ADR-028).
import { act } from 'react-test-renderer';
import { api } from '../../../api/client';
import { createQueryClient } from '../../../api/queryClient';
import { endpoints } from '../../../api/endpoints';
import { chatHub, stopChatHub } from '../../../api/signalr';
import { MESSAGE_RATE_PER_MINUTE } from '../../../api/types/messaging';
import { useBadges } from '../../config/api';
import { db } from '../../../mocks/db';
import { setMockReplyDelay } from '../../../mocks/realtime';
import { DEMO_LOGINS } from '../../../mocks/seed/people';
import { MOCK_REPLY_TEXT } from '../../../mocks/seed/messaging';
import { renderHook, setupMockBackend, signInAs, waitFor } from '../../../mocks/__testutils__/mockApi';
import { setMockScenario } from '../../../mocks/scenarios';
import { oldestFirst, threadMessages, useChatOutbox, useConversations, useMessages } from '../api';
import { useChatRealtime } from '../realtime';

setupMockBackend();
afterEach(() => stopChatHub());

const list = (studentId?: string) => api.call(endpoints.messaging.conversations, { query: { studentId } });
const messages = (id: string, query: { before?: string; limit?: number; after?: string } = {}) =>
  api.call(endpoints.messaging.messages, { path: { id }, query });
const send = (id: string, text: string, idempotencyKey?: string) =>
  api.call(endpoints.messaging.send, { path: { id }, body: { text }, idempotencyKey });

describe('conversations (#24)', () => {
  it('student: teacher threads newest first, the spec example shape, canStart = class teachers without a thread', async () => {
    await signInAs(DEMO_LOGINS.student);
    const h = await renderHook(() => useConversations());
    await waitFor(() => expect(h.current().isSuccess).toBe(true));
    const d = h.current().data!;
    expect(d.total).toBe(2);
    expect(d.items[0]).toEqual({
      conversationId: 'cnv-88',
      with: { userId: 'u-301', name: 'Ms. Khoury', role: 'teacher', detail: 'Mathematics' },
      about: { studentId: 'stu-1041', name: 'Omar Haddad', className: 'EB9 B' },
      last: { text: 'By Monday. Keep it up!', at: '2026-11-16T07:12:30Z', isMine: false },
      unread: 1,
    });
    expect(d.items[1]).toMatchObject({ conversationId: 'cnv-90', unread: 0, with: { name: 'Mr. Daccache', detail: 'French' } });
    const names = d.canStart.map(c => c.name);
    expect(names).toContain('Mr. Itani');
    expect(names).not.toContain('Ms. Khoury');
    expect(names).not.toContain('Mr. Daccache');
    expect(d.canStart.find(c => c.name === 'Mr. Itani')).toEqual({ userId: 'u-302', name: 'Mr. Itani', subject: 'Arabic', subjectCode: 'Ar' });
  });

  it('parent: studentId required and filtered to that child; teacher: all threads, empty canStart', async () => {
    await signInAs(DEMO_LOGINS.parent);
    await expect(list()).rejects.toMatchObject({ status: 400 });
    expect((await list('stu-1041')).items.map(c => c.conversationId)).toEqual(['cnv-95']);
    expect((await list('stu-3188')).items.map(c => c.conversationId)).toEqual(['cnv-97']);
    await signInAs(DEMO_LOGINS.teacher);
    const t = await list();
    expect(t.items.map(c => c.conversationId).sort()).toEqual(['cnv-88', 'cnv-95']);
    expect(t.items.find(c => c.conversationId === 'cnv-95')!.with).toMatchObject({ role: 'parent', name: 'Fadi Haddad' });
    expect(t.canStart).toEqual([]);
  });

  it('empty scenario: no threads, the student can still start one', async () => {
    await signInAs(DEMO_LOGINS.student);
    setMockScenario('empty');
    const d = await list();
    expect(d.items).toEqual([]);
    expect(d.canStart.length).toBeGreaterThan(0);
  });
});

describe('messages (#26)', () => {
  it('pages with the before cursor, marks the thread read and clears the badge', async () => {
    await signInAs(DEMO_LOGINS.student);
    expect((await api.call(endpoints.config.badges, { query: {} })).messages).toBe(1);
    const first = await messages('cnv-88', { limit: 4 });
    expect(first.items.map(m => m.id)).toEqual(['msg-83', 'msg-1', 'msg-2', 'msg-3']);
    expect(first.nextBefore).toBe('msg-83');
    expect(first.items[2]).toEqual({ id: 'msg-2', from: { userId: 'u-1041', name: 'Omar Haddad' }, isMine: true, text: 'Merci Miss! When are corrections due?', at: '2026-11-16T07:12:00Z' });
    const older = await messages('cnv-88', { limit: 4, before: 'msg-83' });
    expect(older).toEqual(expect.objectContaining({ nextBefore: null }));
    expect(older.items.map(m => m.id)).toEqual(['msg-81', 'msg-82']);
    expect((await api.call(endpoints.config.badges, { query: {} })).messages).toBe(0);
    expect((await list()).items[0].unread).toBe(0);
  });

  it('403 for a non-participant, 404 for an unknown thread', async () => {
    await signInAs(DEMO_LOGINS.parent);
    await expect(messages('cnv-88')).rejects.toMatchObject({ status: 403, code: 'NOT_A_PARTICIPANT' });
    await expect(messages('cnv-0')).rejects.toMatchObject({ status: 404 });
  });

  it('useMessages merges pages oldest first', async () => {
    await signInAs(DEMO_LOGINS.student);
    const h = await renderHook(() => useMessages('cnv-88'));
    await waitFor(() => expect(h.current().isSuccess).toBe(true));
    expect(threadMessages(h.current().data).map(m => m.id)).toEqual(['msg-81', 'msg-82', 'msg-83', 'msg-1', 'msg-2', 'msg-3']);
  });
});

describe('send (#27) and start (#25)', () => {
  it('stores the message, replays the same Idempotency-Key, validates the text', async () => {
    await signInAs(DEMO_LOGINS.student);
    setMockReplyDelay(null);
    const a = await send('cnv-88', 'See you Monday', 'key-1');
    const b = await send('cnv-88', 'See you Monday', 'key-1');
    expect(b).toEqual(a);
    expect(db.conversations.find(c => c.id === 'cnv-88')!.messages.filter(m => m.text === 'See you Monday')).toHaveLength(1);
    await expect(send('cnv-88', '   ')).rejects.toMatchObject({ status: 400 });
    await expect(send('cnv-88', 'x'.repeat(2001))).rejects.toMatchObject({ status: 400, code: 'MESSAGE_TOO_LONG' });
  });

  it('429 RATE_LIMITED above 30 per minute', async () => {
    await signInAs(DEMO_LOGINS.student);
    setMockReplyDelay(null);
    for (let i = 0; i < MESSAGE_RATE_PER_MINUTE; i++) {
      await send('cnv-90', `m${i}`);
    }
    await expect(send('cnv-90', 'one too many')).rejects.toMatchObject({ status: 429, code: 'RATE_LIMITED' });
  });

  it('start: a class teacher only, returns the existing thread, appends the text', async () => {
    await signInAs(DEMO_LOGINS.student);
    setMockReplyDelay(null);
    const start = (withUserId: string, text = 'Bonjour') =>
      api.call(endpoints.messaging.startConversation, { body: { withUserId, text } });
    await expect(start('u-309')).rejects.toMatchObject({ status: 403, code: 'NOT_A_TEACHER_OF_CLASS' });
    await expect(start('u-1042')).rejects.toMatchObject({ status: 403 });
    expect(await start('u-301', 'Hello again')).toEqual({ conversationId: 'cnv-88' });
    const created = await start('u-302', 'Bonjour Mr. Itani');
    expect(created.conversationId).not.toBe('cnv-88');
    const d = await list();
    expect(d.items[0]).toMatchObject({ conversationId: created.conversationId, with: { name: 'Mr. Itani' }, last: { text: 'Bonjour Mr. Itani', isMine: true } });
    expect(d.canStart.map(c => c.userId)).not.toContain('u-302');
  });
});

describe('start rules for parents and teachers (#25)', () => {
  it('parent: studentId required; teacher: NOT_LINKED for a student outside their classes', async () => {
    await signInAs(DEMO_LOGINS.parent);
    const start = (body: { withUserId: string; studentId?: string; text: string }) =>
      api.call(endpoints.messaging.startConversation, { body });
    await expect(start({ withUserId: 'u-301', text: 'Hello' })).rejects.toMatchObject({ status: 400 });
    expect(await start({ withUserId: 'u-301', studentId: 'stu-1041', text: 'Hello' })).toEqual({ conversationId: 'cnv-95' });
    await signInAs(DEMO_LOGINS.teacher);
    await expect(start({ withUserId: 'u-3188', studentId: 'stu-3188', text: 'Hi' })).rejects.toMatchObject({ status: 403, code: 'NOT_LINKED' });
  });

  it('parent badge counts the child’s unread threads', async () => {
    await signInAs(DEMO_LOGINS.parent);
    expect((await api.call(endpoints.config.badges, { query: { studentId: 'stu-1041' } })).messages).toBe(1);
    await messages('cnv-95');
    expect((await api.call(endpoints.config.badges, { query: { studentId: 'stu-1041' } })).messages).toBe(0);
  });
});

describe('outbox + SignalR mock', () => {
  it('a send shows "sending", then the confirmed message; the fake reply arrives over the hub with BadgesChanged', async () => {
    await signInAs(DEMO_LOGINS.student);
    setMockReplyDelay(30);
    const h = await renderHook(() => {
      useChatRealtime();
      return { thread: useMessages('cnv-88'), outbox: useChatOutbox('cnv-88'), badges: useBadges() };
    });
    await waitFor(() => expect(h.current().thread.isSuccess).toBe(true));
    await waitFor(() => expect(h.current().badges.data?.messages).toBe(0));
    await act(async () => h.current().outbox.send('Thanks Miss'));
    await waitFor(() => expect(h.current().outbox.items).toEqual([]));
    const texts = () => threadMessages(h.current().thread.data).map(m => m.text);
    expect(texts()).toContain('Thanks Miss');
    expect(chatHub().kind).toBe('mock');
    await waitFor(() => expect(texts()[texts().length - 1]).toBe(MOCK_REPLY_TEXT), 3000);
    await waitFor(() => expect(h.current().badges.data?.messages).toBe(1));
  });

  it('a reply that arrives after leaving the thread is marked read when the thread is reopened', async () => {
    await signInAs(DEMO_LOGINS.student);
    setMockReplyDelay(30);
    // The app's client (staleTime 30 s): a remount within 30 s would not refetch by default.
    const home = await renderHook(() => {
      useChatRealtime();
      return useBadges();
    }, createQueryClient());
    const first = await renderHook(() => ({ thread: useMessages('cnv-88'), outbox: useChatOutbox('cnv-88') }), home.client);
    await waitFor(() => expect(first.current().thread.isSuccess).toBe(true));
    await act(async () => first.current().outbox.send('See you Monday'));
    await waitFor(() => expect(first.current().outbox.items).toEqual([]));
    first.unmount();
    // The teacher answers while the student is back on the list: unread again.
    await waitFor(() => expect(home.current().data?.messages).toBe(1), 3000);
    const again = await renderHook(() => useMessages('cnv-88'), home.client);
    await waitFor(() => expect(threadMessages(again.current().data).slice(-1)[0]?.text).toBe(MOCK_REPLY_TEXT));
    await waitFor(() => expect(home.current().data?.messages).toBe(0));
    const c = db.conversations.find(x => x.id === 'cnv-88')!;
    expect(c.readAt['u-1041']).toBe(c.messages[c.messages.length - 1].at);
  });

  it('a failed send stays "failed" and the retry reuses its Idempotency-Key; a 429 sets rateLimited', async () => {
    await signInAs(DEMO_LOGINS.student);
    setMockReplyDelay(null);
    setMockScenario('errors');
    const h = await renderHook(() => useChatOutbox('cnv-88'));
    await act(async () => h.current().send('Hello'));
    await waitFor(() => expect(h.current().items[0]?.status).toBe('failed'));
    expect(h.current().rateLimited).toBe(true);
    const key = h.current().items[0].idempotencyKey;
    setMockScenario(null);
    await act(async () => h.current().retry(h.current().items[0].localId));
    await waitFor(() => expect(h.current().items).toEqual([]));
    expect(Object.keys(db.idempotency).some(k => k.endsWith(key))).toBe(true);
  });

  it('first send to a new contact starts the thread and reports its id', async () => {
    await signInAs(DEMO_LOGINS.student);
    setMockReplyDelay(null);
    const started = jest.fn();
    const h = await renderHook(() => useChatOutbox(null, { target: { withUserId: 'u-304' }, onStarted: started }));
    await act(async () => h.current().send('Hello Ms. Zein'));
    await waitFor(() => expect(started).toHaveBeenCalledTimes(1));
    expect(db.conversations.find(c => c.id === started.mock.calls[0][0])!.messages[0].text).toBe('Hello Ms. Zein');
  });
});

describe('a page from the backend (newest first)', () => {
  const msg = (id: string, at: string) => ({ id, at, text: id, isMine: false, from: { userId: 'u', name: 'T' } });
  it('oldestFirst puts it oldest first and drops a repeated message', () => {
    const page = [msg('c', '2026-12-20T09:03:00Z'), msg('b', '2026-12-20T09:02:00Z'), msg('b', '2026-12-20T09:02:00Z'), msg('a', '2026-12-20T09:01:00Z')];
    expect(oldestFirst(page).map(m => m.id)).toEqual(['a', 'b', 'c']);
    expect(oldestFirst(oldestFirst(page)).map(m => m.id)).toEqual(['a', 'b', 'c']);
  });
});
