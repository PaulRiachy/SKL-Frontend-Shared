// §6n library hook (spec-materials-library.md #86, spec-screens #29). Digital books only in v1.
import { useQuery } from '@tanstack/react-query';
import { api } from '../../api/client';
import { endpoints } from '../../api/endpoints';
import { qk } from '../../api/queryKeys';

/** #29: the student's digital shelf (students only: 403 for parents and teachers). */
export function useLibrary(studentId: string | null | undefined) {
  return useQuery({
    queryKey: qk.library.forStudent(studentId ?? ''),
    queryFn: ({ signal }) => api.call(endpoints.library.forStudent, { path: { studentId: studentId ?? '' }, signal }),
    enabled: !!studentId,
  });
}
