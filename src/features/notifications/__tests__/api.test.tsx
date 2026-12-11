// C13: §6e notification hooks against the mock backend (spec #21–#23, spec-screens #05).
import { act } from 'react-test-renderer';
import { useBadges } from '../../config/api';
import { DEMO_LOGINS } from '../../../mocks/seed/people';
import { db } from '../../../mocks/db';
import { newTestQueryClient, renderHook, setupMockBackend, signInAs, waitFor } from '../../../mocks/__testutils__/mockApi';
import { setMockScenario } from '../../../mocks/scenarios';
import {
  feedItems,
  feedUnread,
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
} from '../api';

setupMockBackend();

/** Runs a mutation inside act; resolves to its error (or undefined). */
async function run(fn: () => Promise<unknown>): Promise<unknown> {
  let error: unknown;
  await act(async () => {
    try {
      await fn();
    } catch (e) {
      error = e;
    }
  });
  return error;
}

function useFeedAndBadges(studentId?: string) {
  return {
    feed: useNotifications(),
    badges: useBadges(studentId),
    markRead: useMarkNotificationRead(),
    markAll: useMarkAllNotificationsRead(),
  };
}

async function mounted(studentId?: string) {
  const h = await renderHook(() => useFeedAndBadges(studentId), newTestQueryClient());
  await waitFor(() => expect(h.current().feed.isSuccess && h.current().badges.isSuccess).toBe(true));
  return h;
}

describe('useNotifications', () => {
  it('student: own rows newest first, the spec example on top', async () => {
    await signInAs(DEMO_LOGINS.student);
    const h = await mounted();
    const data = h.current().feed.data;
    expect(feedUnread(data)).toBe(2);
    const items = feedItems(data);
    expect(items[0]).toEqual({
      id: 'ntf-1',
      type: 'grade',
      title: 'New grade posted',
      text: 'Mathematics · Quiz — Radicals · 18/20',
      studentId: 'stu-1041',
      studentFirstName: 'Omar',
      target: { screen: 'Grades', params: null },
      read: false,
      at: '2026-11-16T07:21:00Z',
    });
    expect(items.map(n => n.at)).toEqual([...items.map(n => n.at)].sort().reverse());
    expect(h.current().feed.hasNextPage).toBe(false);
  });

  it('pages with hasMore', async () => {
    await signInAs(DEMO_LOGINS.student);
    for (let i = 0; i < 25; i++) {
      db.notifications.push({
        id: `ntf-x${i}`,
        userId: 'u-1041',
        type: 'school',
        title: `Old ${i}`,
        text: '…',
        target: { screen: 'Announcements', params: null },
        read: true,
        at: `2026-10-${String(1 + i).padStart(2, '0')}T08:00:00Z`,
      });
    }
    const h = await mounted();
    expect(feedItems(h.current().feed.data)).toHaveLength(20);
    expect(h.current().feed.hasNextPage).toBe(true);
    await run(() => h.current().feed.fetchNextPage());
    await waitFor(() => expect(feedItems(h.current().feed.data)).toHaveLength(30));
    expect(h.current().feed.hasNextPage).toBe(false);
  });

  it('empty scenario', async () => {
    await signInAs(DEMO_LOGINS.student);
    setMockScenario('empty');
    const h = await mounted();
    expect(feedItems(h.current().feed.data)).toEqual([]);
    expect(feedUnread(h.current().feed.data)).toBe(0);
  });
});

describe('mark read', () => {
  it('one row: read in the feed, and the stored badge goes down', async () => {
    await signInAs(DEMO_LOGINS.student);
    const h = await mounted();
    expect(h.current().badges.data).toMatchObject({ notifications: 2 });
    await run(() => h.current().markRead.mutateAsync('ntf-1'));
    await waitFor(() => expect(h.current().badges.data).toMatchObject({ notifications: 1 }));
    expect(feedItems(h.current().feed.data).find(n => n.id === 'ntf-1')?.read).toBe(true);
    expect(feedUnread(h.current().feed.data)).toBe(1);
  });

  it('is idempotent', async () => {
    await signInAs(DEMO_LOGINS.student);
    const h = await mounted();
    await run(() => h.current().markRead.mutateAsync('ntf-3'));
    await run(() => h.current().markRead.mutateAsync('ntf-3'));
    await waitFor(() => expect(feedUnread(h.current().feed.data)).toBe(2));
  });

  it("404 for another user's row", async () => {
    await signInAs(DEMO_LOGINS.student);
    const h = await mounted();
    expect(await run(() => h.current().markRead.mutateAsync('ntf-60'))).toMatchObject({ status: 404 });
  });

  it('all: feed and badge drop to zero', async () => {
    await signInAs(DEMO_LOGINS.student);
    const h = await mounted();
    await run(() => h.current().markAll.mutateAsync());
    await waitFor(() => expect(h.current().badges.data).toMatchObject({ notifications: 0 }));
    expect(feedItems(h.current().feed.data).every(n => n.read)).toBe(true);
    expect(feedUnread(h.current().feed.data)).toBe(0);
  });

  it("parent: reading a child's row lowers that child's badge only", async () => {
    await signInAs(DEMO_LOGINS.parent);
    const h = await mounted('stu-3188');
    expect(h.current().badges.data).toMatchObject({ notifications: 1 });
    await run(() => h.current().markRead.mutateAsync('ntf-41'));
    await waitFor(() => expect(feedUnread(h.current().feed.data)).toBe(3));
    expect(db.parentBadges['u-201']['stu-1041'].notifications).toBe(2);
    expect(db.parentBadges['u-201']['stu-3188'].notifications).toBe(1);
  });
});
