// §6c hooks: student/parent home and teacher home. Badges come from useBadges, not from home.
import { useQuery } from '@tanstack/react-query';
import { api } from '../../api/client';
import { endpoints } from '../../api/endpoints';
import { isEndpointAvailable } from '../../api/availability';
import { qk } from '../../api/queryKeys';

/** Students pass their own studentId; parents the active child's. */
export function useStudentHome(studentId: string | null | undefined) {
  return useQuery({
    queryKey: qk.home.student(studentId ?? ''),
    queryFn: ({ signal }) => api.call(endpoints.home.student, { path: { studentId: studentId ?? '' }, signal }),
    enabled: !!studentId && isEndpointAvailable(endpoints.home.student),
  });
}

/** `date` is a school date (YYYY-MM-DD); the server defaults to today in Asia/Beirut. */
export function useTeacherHome(date?: string) {
  return useQuery({
    queryKey: qk.home.teacher(date),
    queryFn: ({ signal }) => api.call(endpoints.home.teacher, { query: { date }, signal }),
    enabled: isEndpointAvailable(endpoints.home.teacher),
  });
}
