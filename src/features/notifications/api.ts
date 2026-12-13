// §6e notification hooks (spec-announcements-notifications.md #21–#23, spec-screens #05).
// Reading invalidates the notifications and badges queries (the badge count comes from /badges, never
// from counting rows here). No polling: push (C39) invalidates the feed too.
import { useInfiniteQuery, useMutation, useQueryClient, type InfiniteData, type QueryClient } from '@tanstack/react-query';
import { api } from '../../api/client';
import { endpoints } from '../../api/endpoints';
import { qk } from '../../api/queryKeys';
import type { NotificationsPage } from '../../api/types/notifications';

export const NOTIFICATIONS_PAGE_SIZE = 20;


type Feed = InfiniteData<NotificationsPage, number>;

export function useNotifications(opts: { enabled?: boolean } = {}) {
  return useInfiniteQuery({
    queryKey: qk.notifications.list(),
    queryFn: ({ pageParam, signal }) =>
      api.call(endpoints.notifications.list, { query: { page: pageParam, pageSize: NOTIFICATIONS_PAGE_SIZE }, signal }),
    initialPageParam: 1,
    getNextPageParam: (last, pages) => (last.hasMore ? pages.length + 1 : undefined),
    enabled: opts.enabled ?? true,
  });
}

/** Rows of every loaded page, in order. */
export function feedItems(data: { pages: NotificationsPage[] } | undefined) {
  return data?.pages.flatMap(p => p.items) ?? [];
}

/** The server's unread count, from the first page. */
export function feedUnread(data: { pages: NotificationsPage[] } | undefined): number {
  return data?.pages[0]?.unread ?? 0;
}

function patchFeed(qc: QueryClient, patch: (page: NotificationsPage) => NotificationsPage) {
  qc.setQueryData<Feed>(qk.notifications.list(), old => (old ? { ...old, pages: old.pages.map(patch) } : old));
}

async function refresh(qc: QueryClient) {
  await Promise.all([
    qc.invalidateQueries({ queryKey: qk.notifications.all }),
    qc.invalidateQueries({ queryKey: qk.config.badgesAll() }),
  ]);
}

/** #22: idempotent. The row turns read at once; the feed and badges refetch afterwards. */
export function useMarkNotificationRead() {
  const qc = useQueryClient();
  return useMutation({
    // Nobody waits for this one: offline it stays pending (the row reads as read) and goes out on reconnect.
    networkMode: 'online',
    mutationFn: (id: string) => api.call(endpoints.notifications.markRead, { path: { id } }),
    onMutate: async id => {
      await qc.cancelQueries({ queryKey: qk.notifications.list() });
      const previous = qc.getQueryData<Feed>(qk.notifications.list());
      const wasUnread = feedItems(previous).some(n => n.id === id && !n.read);
      patchFeed(qc, page => ({
        ...page,
        unread: wasUnread ? Math.max(0, page.unread - 1) : page.unread,
        items: page.items.map(n => (n.id === id ? { ...n, read: true } : n)),
      }));
      return { previous };
    },
    onError: (_e, _id, ctx) => {
      if (ctx?.previous) {
        qc.setQueryData(qk.notifications.list(), ctx.previous);
      }
    },
    onSettled: () => refresh(qc),
  });
}

/** #23: every row read; invalidate notifications and badges. */
export function useMarkAllNotificationsRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api.call(endpoints.notifications.markAllRead),
    onMutate: async () => {
      await qc.cancelQueries({ queryKey: qk.notifications.list() });
      const previous = qc.getQueryData<Feed>(qk.notifications.list());
      patchFeed(qc, page => ({ ...page, unread: 0, items: page.items.map(n => ({ ...n, read: true })) }));
      return { previous };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.previous) {
        qc.setQueryData(qk.notifications.list(), ctx.previous);
      }
    },
    onSettled: () => refresh(qc),
  });
}
