// §6r student profile hook (spec-profiles.md #103). The response is no-store: it stays in memory only
// (queries are never persisted) and goes with the session. /me/profile lives in features/config/api.
import { useQuery } from '@tanstack/react-query';
import { api } from '../../api/client';
import { endpoints } from '../../api/endpoints';
import { qk } from '../../api/queryKeys';
import type { Locale } from '../../api/types/common';

/** #33 (student), #40 (parent, C28). Class, exam and address are server labels: the key carries the locale. */
export function useStudentProfile(studentId: string | null | undefined, locale: Locale) {
  return useQuery({
    queryKey: qk.profiles.student(studentId ?? '', locale),
    queryFn: ({ signal }) => api.call(endpoints.profiles.student, { path: { studentId: studentId ?? '' }, signal }),
    enabled: !!studentId,
  });
}
