// §6p fees hooks, student/parent side (spec-fees.md #92 #95). The receipt link is short-lived, so it is
// fetched when the user taps "Download PDF" (a mutation, not cached). Paying: C26.
import { useMutation, useQuery } from '@tanstack/react-query';
import { api } from '../../api/client';
import { endpoints } from '../../api/endpoints';
import { qk } from '../../api/queryKeys';
import type { Locale } from '../../api/types/common';
import type { ReceiptLink } from '../../api/types/fees';

/** #30. Titles come translated by the server (Accept-Language), so the key carries the locale. */
export function useStudentFees(studentId: string | null | undefined, locale: Locale) {
  return useQuery({
    queryKey: qk.fees.forStudent(studentId ?? '', locale),
    queryFn: ({ signal }) => api.call(endpoints.fees.forStudent, { path: { studentId: studentId ?? '' }, signal }),
    enabled: !!studentId,
  });
}

/** #32: `mutateAsync(receiptId)` resolves with the signed PDF link. */
export function useReceipt() {
  return useMutation<ReceiptLink, unknown, string>({
    networkMode: 'always',
    mutationFn: receiptId => api.call(endpoints.fees.receipt, { path: { receiptId } }),
  });
}
