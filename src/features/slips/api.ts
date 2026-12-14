// §6q permission slips hooks, parents (spec-parent-services.md #96 #97, spec-screens #42 #43). The screens are in the
// Parent app (features/parent-services).
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/client';
import { endpoints } from '../../api/endpoints';
import { isAppError, isOutcomeUnknown } from '../../api/errors';
import { qk } from '../../api/queryKeys';
import { refreshAfterAction } from '../../api/refresh';
import type { Locale } from '../../api/types/common';
import type { SlipResponseRequest, SlipResponseResult } from '../../api/types/slips';

/** #42. Titles and details come translated by the server, so the key carries the locale. */
export function useStudentSlips(studentId: string | null | undefined, locale: Locale) {
  return useQuery({
    queryKey: qk.slips.forStudent(studentId ?? '', locale),
    queryFn: ({ signal }) => api.call(endpoints.slips.forStudent, { path: { studentId: studentId ?? '' }, signal }),
    enabled: !!studentId,
  });
}

/** The slip can't be answered any more: the other parent was faster (409) or the deadline passed (422). */
export function isSlipClosed(e: unknown): boolean {
  return isAppError(e) && (e.status === 409 || e.status === 422);
}

export interface RespondSlipVars {
  slipId: string;
  response: SlipResponseRequest;
}

export interface RespondSlipCallbacks {
  /** Mutation-level callbacks: they run even if the sheet was closed (unmounted) while sending. */
  onSuccess?: (res: SlipResponseResult, vars: RespondSlipVars) => void;
  onError?: (e: unknown, vars: RespondSlipVars) => void;
}

/** #97: sign or decline. Signing a paid slip adds a fee, so Fees and the Calendar (fee dues) are refetched too. */
export function useRespondSlip(studentId: string, callbacks: RespondSlipCallbacks = {}) {
  const client = useQueryClient();
  const refresh = () => refreshAfterAction(client, qk.slips.all, qk.fees.all, qk.calendar.all);
  return useMutation<SlipResponseResult, unknown, RespondSlipVars>({
    mutationFn: ({ slipId, response }) =>
      api.call(endpoints.slips.respond, { path: { slipId }, query: { studentId }, body: response }),
    onSuccess: (res, vars) => {
      callbacks.onSuccess?.(res, vars);
      return refresh();
    },
    onError: (e, vars) => {
      callbacks.onError?.(e, vars);
      // Closed, or maybe answered after all: show what the server has.
      return isSlipClosed(e) || isOutcomeUnknown(e) ? refresh() : undefined;
    },
  });
}
