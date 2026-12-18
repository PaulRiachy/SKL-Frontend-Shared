// §6p fees hooks (spec-fees.md #92–#95). The receipt link is short-lived, so it is fetched when the user taps
// "Download PDF" (a mutation, not cached). Saving a card and paying are parents only (C26):
// their screens are in the Parent app (features/checkout).
import { useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/client';
import { endpoints } from '../../api/endpoints';
import { AppError, isAppError, isOutcomeUnknown } from '../../api/errors';
import { newIdempotencyKey } from '../../api/idempotency';
import { qk } from '../../api/queryKeys';
import { refreshAfterAction } from '../../api/refresh';
import type { Locale } from '../../api/types/common';
import { isFeeOpen, type FeeItem, type PayFeesRequest, type PaymentResult, type ReceiptLink, type SaveCardResponse } from '../../api/types/fees';
import { tokenizeCard, type CardDetails } from '../../services/cardGateway';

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

export interface SaveCardOptions {
  cardholderName?: string;
  setAsDefault?: boolean;
}

/**
 * #93: the gateway turns the card into a token, and only the token is sent. The card details are not mutation
 * variables, because TanStack would keep those in its cache.
 */
export function useSaveCard() {
  const client = useQueryClient();
  const details = useRef<(CardDetails & SaveCardOptions) | null>(null);
  const mutation = useMutation<SaveCardResponse, unknown, void>({
    gcTime: 0,
    mutationFn: async () => {
      const card = details.current;
      details.current = null;
      if (!card) {
        throw new Error('No card');
      }
      const { cardholderName, setAsDefault } = card;
      return api.call(endpoints.fees.saveCard, { body: { gatewayToken: await tokenizeCard(card), cardholderName, setAsDefault } });
    },
    // The new card must be in `savedCards` before the form closes, so this one is awaited.
    onSuccess: () => client.invalidateQueries({ queryKey: qk.fees.all }),
  });
  return {
    isPending: mutation.isPending,
    save: (card: CardDetails, options: SaveCardOptions = {}) => {
      details.current = { ...card, ...options };
      return mutation.mutateAsync();
    },
  };
}

export const feesTotal = (fees: readonly FeeItem[]) => fees.reduce((sum, f) => sum + f.remainingAmountUsd, 0);

interface PayAttempt {
  studentId: string;
  feeIds: string[];
  key: string;
  /** It may have been paid: the key must survive until an answer settles it. */
  unknown: boolean;
}

/** Attempts without a clear answer yet, by request. Outside the hook, so leaving the screen doesn't lose the key. */
const attempts = new Map<string, PayAttempt>();

const printOf = (studentId: string, { feeIds, savedCardId }: PayFeesRequest) =>
  JSON.stringify([studentId, savedCardId, ...[...feeIds].sort()]);

const overlaps = (a: PayAttempt, studentId: string, feeIds: string[]) =>
  a.studentId === studentId && a.feeIds.some(id => feeIds.includes(id));

/** These fees are settled (paid): no attempt for any of them is worth repeating. */
function forgetAttempts(studentId: string, feeIds: string[]): void {
  for (const [print, a] of [...attempts]) {
    if (overlaps(a, studentId, feeIds)) {
      attempts.delete(print);
    }
  }
}

const isAlreadyPaid = (e: unknown) => isAppError(e) && e.status === 409 && (!e.code || e.code === 'ALREADY_PAID');

export interface PayFeesCallbacks {
  /** Mutation-level callbacks: they run even if the sheet was closed while paying. */
  onSuccess?: (res: PaymentResult, vars: PayFeesRequest) => void;
  onError?: (e: unknown, vars: PayFeesRequest) => void;
}

/**
 * #94. Never pays twice:
 * - The same request keeps its Idempotency-Key until an answer settles it (paid, 402, already paid). After an unknown
 *   outcome another refusal (429, 401…) says nothing about the first attempt, so the key stays.
 * - A different request (another card or selection) for a fee with an unknown outcome first asks the server whether the
 *   fee is paid. The server must still lock a fee while its payment is in progress (ADR-034).
 */
export function usePayFees(studentId: string, callbacks: PayFeesCallbacks = {}) {
  const client = useQueryClient();
  const refresh = () => refreshAfterAction(client, qk.fees.all, qk.calendar.all);

  return useMutation<PaymentResult, unknown, PayFeesRequest>({
    mutationFn: async vars => {
      const print = printOf(studentId, vars);
      const feeIds = [...vars.feeIds].sort();
      let attempt = attempts.get(print);
      if (!attempt) {
        if ([...attempts.values()].some(a => a.unknown && overlaps(a, studentId, feeIds))) {
          const now = await api.call(endpoints.fees.forStudent, { path: { studentId } });
          if (now.items.some(f => !isFeeOpen(f) && feeIds.includes(f.feeId))) {
            throw new AppError({ kind: 'http', status: 409, code: 'ALREADY_PAID' });
          }
        }
        attempt = { studentId, feeIds, key: newIdempotencyKey(), unknown: false };
        attempts.set(print, attempt);
      }
      return api.call(endpoints.fees.pay, {
        path: { studentId },
        body: { feeIds, savedCardId: vars.savedCardId },
        idempotencyKey: attempt.key,
      });
    },
    onSuccess: (res, vars) => {
      forgetAttempts(studentId, vars.feeIds);
      callbacks.onSuccess?.(res, vars);
      return refresh();
    },
    onError: (e, vars) => {
      const print = printOf(studentId, vars);
      const attempt = attempts.get(print);
      const unknown = isOutcomeUnknown(e);
      if (isAlreadyPaid(e)) {
        forgetAttempts(studentId, vars.feeIds);
      } else if (attempt && unknown) {
        attempt.unknown = true;
      } else if (!attempt?.unknown || (isAppError(e) && e.status === 402)) {
        attempts.delete(print);
      }
      callbacks.onError?.(e, vars);
      // Already paid, or maybe paid: show what the server has.
      return unknown || isAlreadyPaid(e) ? refresh() : undefined;
    },
  });
}

/** DELETE /me/cards/{id}: direct API only, so live builds never show the button (`useFeatureAvailable`, ADR-054). */
export function useDeleteCard() {
  const client = useQueryClient();
  return useMutation<void, unknown, string>({
    mutationFn: savedCardId => api.call(endpoints.fees.deleteCard, { path: { savedCardId } }),
    onSuccess: () => client.invalidateQueries({ queryKey: qk.fees.all }),
  });
}
