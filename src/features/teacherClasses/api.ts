// §6s hooks: My classes (#48) and Class detail (#49). Teacher only.
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api } from '../../api/client';
import { endpoints } from '../../api/endpoints';
import { qk } from '../../api/queryKeys';
import type { TeacherClassesFilter } from '../../api/types/teacherClasses';

/** Switching the filter keeps the previous list on screen until the new one arrives (the chips stay put). */
export function useTeacherClasses(filter: TeacherClassesFilter = 'today', termId?: string) {
  return useQuery({
    placeholderData: keepPreviousData,
    queryKey: qk.teacherClasses.list(filter, termId),
    queryFn: ({ signal }) => api.call(endpoints.teacherClasses.list, { query: { filter, termId }, signal }),
  });
}

/** `date` is a school date (YYYY-MM-DD); the server defaults to today in Asia/Beirut. */
export function useClassDetail(classId: string | undefined, date?: string) {
  return useQuery({
    queryKey: qk.teacherClasses.detail(classId ?? '', date),
    queryFn: ({ signal }) => api.call(endpoints.teacherClasses.detail, { path: { classId: classId ?? '' }, query: { date }, signal }),
    enabled: !!classId,
  });
}
