// §6m lesson-log hooks (spec-agenda-lessons.md #77, #78; spec-screens #65, #66; C34). Teachers only.
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { api } from '../../api/client';
import { endpoints } from '../../api/endpoints';
import { qk } from '../../api/queryKeys';
import { refreshAfterAction } from '../../api/refresh';
import type {
  LessonLogResponse,
  SaveLessonRequest,
  SaveLessonResponse,
} from '../../api/types/lessonLog';

/** #77: the caller's lessons in [from, to], newest day first. */
export function useLessonLog(from: string, to: string, enabled = true) {
  return useQuery<LessonLogResponse>({
    queryKey: qk.lessonLog.range(from, to),
    queryFn: ({ signal }) =>
      api.call(endpoints.lessonLog.list, { query: { from, to }, signal }),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export interface SaveLessonVars extends SaveLessonRequest {
  classId: string;
  date: string;
  period: number;
}

/** #78: upsert. 403 CLASS_NOT_ASSIGNED, 422 field errors (chapter, covered) or LESSON_NOT_FINISHED. */
export function useSaveLesson() {
  const client = useQueryClient();
  return useMutation<SaveLessonResponse, unknown, SaveLessonVars>({
    mutationFn: ({ classId, date, period, ...body }) =>
      api.call(endpoints.lessonLog.save, {
        path: { classId, date, period },
        body,
      }),
    onSuccess: () =>
      refreshAfterAction(client, qk.lessonLog.all, qk.agenda.all),
  });
}
