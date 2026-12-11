// §6e announcements hook (spec-announcements-notifications.md #19, spec-screens #10). One infinite feed
// per scope (student: none; parent: one child or all; teacher: mine). Newest first; `total` drives paging.
import { useInfiniteQuery } from '@tanstack/react-query';
import { api } from '../../api/client';
import { endpoints } from '../../api/endpoints';
import { qk } from '../../api/queryKeys';
import type { AnnouncementsPage } from '../../api/types/announcements';

export const ANNOUNCEMENTS_PAGE_SIZE = 20;

export function useAnnouncements(scope: { studentId?: string; mine?: boolean } = {}) {
  return useInfiniteQuery({
    queryKey: qk.announcements.list(scope),
    queryFn: ({ pageParam, signal }) =>
      api.call(endpoints.announcements.list, {
        query: { studentId: scope.studentId, mine: scope.mine, page: pageParam, pageSize: ANNOUNCEMENTS_PAGE_SIZE },
        signal,
      }),
    initialPageParam: 1,
    getNextPageParam: (last, pages) =>
      pages.reduce((n, p) => n + p.items.length, 0) < last.total && last.items.length > 0 ? pages.length + 1 : undefined,
  });
}

/** Rows of every loaded page, in order. */
export function announcementItems(data: { pages: AnnouncementsPage[] } | undefined) {
  return data?.pages.flatMap(p => p.items) ?? [];
}
