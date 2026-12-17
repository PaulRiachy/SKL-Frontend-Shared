// §6e announcements hook (spec-announcements-notifications.md #19, spec-screens #10). One infinite feed
// per scope (student: none; parent: one child or all; teacher: mine). Newest first; `total` drives paging.
import { keepPreviousData, useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/client';
import { endpoints } from '../../api/endpoints';
import { qk } from '../../api/queryKeys';
import type { AnnouncementAudience, AnnouncementCreateResponse, AnnouncementsPage } from '../../api/types/announcements';
import { uploadFile, type LocalFile } from '../../api/files';
import { refreshAfterAction } from '../../api/refresh';

export const ANNOUNCEMENTS_PAGE_SIZE = 20;

/** `keepPrevious`: the tabs of a teacher's feed keep the old list on screen while the other one loads. */
export function useAnnouncements(scope: { studentId?: string; mine?: boolean } = {}, options: { keepPrevious?: boolean } = {}) {
  return useInfiniteQuery({
    queryKey: qk.announcements.list(scope),
    queryFn: ({ pageParam, signal }) =>
      api.call(endpoints.announcements.list, {
        query: { studentId: scope.studentId, mine: scope.mine, page: pageParam, pageSize: ANNOUNCEMENTS_PAGE_SIZE },
        signal,
      }),
    initialPageParam: 1,
    ...(options.keepPrevious ? { placeholderData: keepPreviousData } : {}),
    getNextPageParam: (last, pages) =>
      pages.reduce((n, p) => n + p.items.length, 0) < last.total && last.items.length > 0 ? pages.length + 1 : undefined,
  });
}

/** Rows of every loaded page, in order. */
export function announcementItems(data: { pages: AnnouncementsPage[] } | undefined) {
  return data?.pages.flatMap(p => p.items) ?? [];
}

export interface PostAnnouncementVars {
  title: string;
  body: string;
  audience: AnnouncementAudience;
  /** Uploaded first (purpose=announcement), in order; the post sends their ids. */
  files: LocalFile[];
  /** ISO instant in the future: the post stays scheduled until then. */
  scheduledAt?: string;
}

/** #11, teachers (#20): upload the files, then POST /announcements. 422 field errors; 403 for a class not assigned. */
export function useCreateAnnouncement() {
  const client = useQueryClient();
  return useMutation<AnnouncementCreateResponse, unknown, PostAnnouncementVars>({
    mutationFn: async ({ files, ...rest }) => {
      const attachmentFileIds: string[] = [];
      for (const file of files) {
        attachmentFileIds.push((await uploadFile(file, 'announcement')).fileId);
      }
      return api.call(endpoints.announcements.create, { body: { ...rest, attachmentFileIds } });
    },
    onSuccess: () => refreshAfterAction(client, qk.announcements.all),
  });
}
