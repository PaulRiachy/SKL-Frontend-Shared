// §6s teacher reports hooks (spec #109 #110, screen #79; C37). `classId` omitted = every class the teacher teaches.
import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';
import { api } from '../../api/client';
import { isEndpointAvailable } from '../../api/availability';
import { endpoints } from '../../api/endpoints';
import { qk } from '../../api/queryKeys';
import type { ReportExport } from '../../api/types/reports';

/** Switching the class chip keeps the previous report on screen until the new one arrives. */
export function useTeacherReports(classId?: string, termId?: string) {
  return useQuery({
    placeholderData: keepPreviousData,
    queryKey: qk.reports.teacher(termId, classId),
    queryFn: ({ signal }) => api.call(endpoints.reports.teacher, { query: { classId, termId }, signal }),
    enabled: isEndpointAvailable(endpoints.reports.teacher),
  });
}

/** #110: a short-lived PDF link; the screen opens it (services/openExternal). */
export function useExportReport() {
  return useMutation<ReportExport, unknown, { classId?: string; termId?: string }>({
    mutationFn: query => api.call(endpoints.reports.export, { query }),
  });
}
