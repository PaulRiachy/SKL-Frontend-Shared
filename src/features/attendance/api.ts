// §6l attendance hook (spec-attendance.md #68, spec-screens #25): term rate, counts and recent days.
// Parents also get `pendingAlerts` (the excuse flow lands in C25).
import { useQuery } from '@tanstack/react-query';
import { api } from '../../api/client';
import { endpoints } from '../../api/endpoints';
import { qk } from '../../api/queryKeys';

/** termId omitted = the active term. */
export function useAttendance(studentId: string | null | undefined, termId?: string) {
  return useQuery({
    queryKey: qk.attendance.forStudent(studentId ?? '', termId),
    queryFn: ({ signal }) =>
      api.call(endpoints.attendance.forStudent, { path: { studentId: studentId ?? '' }, query: { termId }, signal }),
    enabled: !!studentId,
  });
}
