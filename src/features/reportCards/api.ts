// §6j report-card hooks, student/parent side (spec-report-cards.md #49–#51, spec-screens #16–#17).
// - The PDF link is short-lived, so it is fetched when the user taps "Download PDF" (a mutation, not cached).
// - 503 = rendering timed out (spec #51 "retry"): one automatic retry after PDF_RETRY_DELAY_MS, then the
//   error reaches the screen (toast with Retry). ADR-023.
import { useMutation, useQuery } from '@tanstack/react-query';
import { api } from '../../api/client';
import { endpoints } from '../../api/endpoints';
import { isAppError } from '../../api/errors';
import { qk } from '../../api/queryKeys';
import type { ReportCardPdf } from '../../api/types/reportCards';

export const PDF_RETRY_DELAY_MS = 1500;

/** #16: the locked current term + released cards. */
export function useReportCards(studentId: string | null | undefined) {
  return useQuery({
    queryKey: qk.reportCards.forStudent(studentId ?? ''),
    queryFn: ({ signal }) => api.call(endpoints.reportCards.forStudent, { path: { studentId: studentId ?? '' }, signal }),
    enabled: !!studentId,
  });
}

/** #17: a released snapshot (403 REPORT_CARD_LOCKED before release). */
export function useReportCard(reportCardId: string | undefined) {
  return useQuery({
    queryKey: qk.reportCards.detail(reportCardId ?? ''),
    queryFn: ({ signal }) => api.call(endpoints.reportCards.detail, { path: { reportCardId: reportCardId ?? '' }, signal }),
    enabled: !!reportCardId,
  });
}

export const isRenderTimeout = (e: unknown) => isAppError(e) && e.status === 503;

/** #51: fetch the PDF link on demand. `mutateAsync(reportCardId)` resolves with the signed link. */
export function useReportCardPdf() {
  return useMutation<ReportCardPdf, unknown, string>({
    mutationFn: reportCardId => api.call(endpoints.reportCards.pdf, { path: { reportCardId } }),
    retry: (failures, e) => failures < 1 && isRenderTimeout(e),
    retryDelay: PDF_RETRY_DELAY_MS,
  });
}
