// §6j report-card hooks, student/parent side (spec-report-cards.md #49–#51, spec-screens #16–#17).
// - The PDF link is short-lived, so it is fetched when the user taps "Download PDF" (a mutation, not cached).
// - 503 = rendering timed out (spec #51 "retry"): one automatic retry after PDF_RETRY_DELAY_MS, then the
//   error reaches the screen (toast with Retry). ADR-023.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/client';
import { endpoints } from '../../api/endpoints';
import { isAppError } from '../../api/errors';
import { qk } from '../../api/queryKeys';
import { refreshAfterAction } from '../../api/refresh';
import { parseMention } from '../../utils/format';
import type {
  AcknowledgeReportCardResponse,
  ReportCardPdf,
  SubmitReportCardResponse,
  UpdateCommentsRequest,
  UpdateCommentsResponse,
} from '../../api/types/reportCards';

export const PDF_RETRY_DELAY_MS = 1500;

/**
 * The backend reports a card the coordinator released as `status: 'released'` (class list rows and the teacher
 * fields of #50). For the teacher it is the same locked stage as `approved`, and a status we do not map would crash
 * the status badge, so it is folded into `approved` here.
 */
export function foldReleased<S extends string | null | undefined>(status: S): S {
  return (status === ('released' as string) ? ('approved' as S) : status) as S;
}

/** #16: the locked current term + released cards. */
export function useReportCards(studentId: string | null | undefined) {
  return useQuery({
    queryKey: qk.reportCards.forStudent(studentId ?? ''),
    queryFn: async ({ signal }) => {
      const list = await api.call(endpoints.reportCards.forStudent, { path: { studentId: studentId ?? '' }, signal });
      return { ...list, items: list.items.map(i => ({ ...i, mention: parseMention(i.mention) })) };
    },
    enabled: !!studentId,
  });
}

/** #17: a released snapshot (403 REPORT_CARD_LOCKED before release). */
export function useReportCard(reportCardId: string | undefined) {
  return useQuery({
    queryKey: qk.reportCards.detail(reportCardId ?? ''),
    queryFn: async ({ signal }) => {
      const card = await api.call(endpoints.reportCards.detail, { path: { reportCardId: reportCardId ?? '' }, signal });
      return { ...card, mention: parseMention(card.mention), status: foldReleased(card.status) };
    },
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

export interface AcknowledgeCallbacks {
  onSuccess?: (res: AcknowledgeReportCardResponse) => void;
  onError?: (e: unknown) => void;
}

/** #52, parents: `mutate(signerName)` once the parent has ticked "I have read this report card". */
export function useAcknowledgeReportCard(reportCardId: string, callbacks: AcknowledgeCallbacks = {}) {
  const client = useQueryClient();
  return useMutation<AcknowledgeReportCardResponse, unknown, string>({
    mutationFn: signerName =>
      api.call(endpoints.reportCards.acknowledge, {
        path: { reportCardId },
        body: { signerName: signerName.trim(), confirmedRead: true },
      }),
    onSuccess: res => {
      callbacks.onSuccess?.(res);
      return refreshAfterAction(client, qk.reportCards.all);
    },
    onError: e => {
      callbacks.onError?.(e);
      return isAppError(e) && e.status === 409 ? refreshAfterAction(client, qk.reportCards.all) : undefined;
    },
  });
}

// ---- Teachers (C32, ADR-040) ---------------------------------------------------------------------------

/** #53: the class checklist. termId omitted = the active term. */
export function useClassReportCards(classId: string | undefined, termId?: string) {
  return useQuery({
    queryKey: qk.reportCards.forClass(classId ?? '', termId),
    queryFn: ({ signal }) =>
      api.call(endpoints.reportCards.forClass, { path: { classId: classId ?? '' }, query: { termId }, signal }),
    select: data => ({ ...data, students: data.students.map(r => ({ ...r, status: foldReleased(r.status), mention: parseMention(r.mention) })) }),
    enabled: !!classId,
  });
}

/** #50 (T): the same snapshot as #17 plus `edit`. Use `useReportCard`; the server adds `edit` for teachers. */

/** #54: save comments; the homeroom teacher also sends conduct and effort. 409 refetches the card. */
export function useUpdateComments(reportCardId: string) {
  const client = useQueryClient();
  return useMutation<UpdateCommentsResponse, unknown, UpdateCommentsRequest>({
    mutationFn: body => api.call(endpoints.reportCards.updateComments, { path: { reportCardId }, body }),
    onSuccess: () => refreshAfterAction(client, qk.reportCards.all),
    onError: e => (isAppError(e) && e.status === 409 ? refreshAfterAction(client, qk.reportCards.all) : undefined),
  });
}

/** #55: submit to the coordinator (locks edits). 422 REPORT_CARD_INCOMPLETE / MARKS_NOT_PUBLISHED, 409 ALREADY_SUBMITTED. */
export function useSubmitReportCard(reportCardId: string) {
  const client = useQueryClient();
  return useMutation<SubmitReportCardResponse, unknown, void>({
    mutationFn: () => api.call(endpoints.reportCards.submit, { path: { reportCardId } }),
    onSuccess: () => refreshAfterAction(client, qk.reportCards.all),
    onError: e => (isAppError(e) && e.status === 409 ? refreshAfterAction(client, qk.reportCards.all) : undefined),
  });
}
