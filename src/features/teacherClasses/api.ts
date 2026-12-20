// §6s hooks: My classes (#48) and Class detail (#49). Teacher only.
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api } from '../../api/client';
import { endpoints } from '../../api/endpoints';
import { qk } from '../../api/queryKeys';
import { parseMention } from '../../utils/format';
import type { TeacherClassesFilter } from '../../api/types/teacherClasses';

/** Switching the filter keeps the previous list on screen until the new one arrives (the chips stay put). */
export function useTeacherClasses(filter: TeacherClassesFilter = 'today', termId?: string) {
  return useQuery({
    placeholderData: keepPreviousData,
    queryKey: qk.teacherClasses.list(filter, termId),
    // The server writes mentions as labels ("Very good"); screens use the enum.
    queryFn: async ({ signal }) => {
      const data = await api.call(endpoints.teacherClasses.list, { query: { filter, termId }, signal });
      return { ...data, classes: data.classes.map(c => ({ ...c, mention: parseMention(c.mention) })) };
    },
  });
}

/** `date` is a school date (YYYY-MM-DD); the server defaults to today in Asia/Beirut. */
export function useClassDetail(classId: string | undefined, date?: string, classCourseId?: string) {
  return useQuery({
    queryKey: qk.teacherClasses.detail(classId ?? '', date, classCourseId),
    queryFn: ({ signal }) => api.call(endpoints.teacherClasses.detail, { path: { classId: classId ?? '' }, query: { date, classCourseId }, signal }),
    enabled: !!classId,
  });
}

/**
 * The teacher's course row for a class (C43): the one named by `classCourseId`, else the first course in that class.
 * Screens read the subject, `subjectId` and `isHomeroom` from it (the detail no longer carries them).
 */
export function useCourse(classId: string | undefined, classCourseId?: string) {
  const query = useTeacherClasses('all');
  const rows = (query.data?.classes ?? []).filter(c => c.classId === classId);
  const course = (classCourseId ? rows.find(c => c.classCourseId === classCourseId) : undefined) ?? rows[0];
  return { course, courses: rows, query };
}
