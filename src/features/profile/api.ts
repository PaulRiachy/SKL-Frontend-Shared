// §6r student profile hooks (spec-profiles.md #103–#106). The profile is no-store: it stays in memory only
// (queries are never persisted) and goes with the session. /me/profile lives in features/config/api.
// The parent actions (#104 nurse review, #105/#106 pickups, C28) refetch the profile when they settle.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/client';
import { endpoints } from '../../api/endpoints';
import { errorMessageKey, isAppError, isOutcomeUnknown } from '../../api/errors';
import { qk } from '../../api/queryKeys';
import type { Locale } from '../../api/types/common';
import type { AddPickupRequest, MedicalUpdateCreated, PickupCreated } from '../../api/types/profiles';

/** #33 (student), #40 (parent). Class, exam and address are server labels: the key carries the locale. */
export function useStudentProfile(studentId: string | null | undefined, locale: Locale) {
  return useQuery({
    queryKey: qk.profiles.student(studentId ?? '', locale),
    queryFn: ({ signal }) => api.call(endpoints.profiles.student, { path: { studentId: studentId ?? '' }, signal }),
    enabled: !!studentId,
  });
}

export interface ProfileMutationCallbacks<T> {
  /** Mutation-level callbacks: they run even if the sheet was closed (unmounted) while sending. */
  onSuccess?: (res: T) => void;
  onError?: (e: unknown) => void;
}

/**
 * The message for a failed #104/#105: the spec gives these 409s no code, so a bare 409 reads as the one the action can
 * meet (ADR-036).
 */
export function profileErrorKey(e: unknown, action: 'medicalReview' | 'addPickup'): string {
  if (isAppError(e) && e.kind === 'http' && e.status === 409 && (!e.code || e.code === 'CONFLICT')) {
    return action === 'medicalReview' ? 'errors.MEDICAL_REVIEW_OPEN' : 'errors.PICKUP_DUPLICATE';
  }
  return errorMessageKey(e);
}

/** Every locale's copy of the child's profile. */
function useRefreshProfile() {
  const client = useQueryClient();
  return () => client.invalidateQueries({ queryKey: qk.profiles.all });
}

/** #104: ask the nurse to review the health data. 409 MEDICAL_REVIEW_OPEN when one is already open: refetch to show it. */
export function useRequestMedicalUpdate(studentId: string, callbacks: ProfileMutationCallbacks<MedicalUpdateCreated> = {}) {
  const refresh = useRefreshProfile();
  return useMutation<MedicalUpdateCreated, unknown, void>({
    mutationFn: () =>
      api.call(endpoints.profiles.requestMedicalUpdate, { path: { studentId }, body: { requestType: 'profileReview' } }),
    onSuccess: res => {
      callbacks.onSuccess?.(res);
      return refresh();
    },
    onError: e => {
      callbacks.onError?.(e);
      return isOutcomeUnknown(e) || (isAppError(e) && e.status === 409) ? refresh() : undefined;
    },
  });
}

/** #105: authorise a person. 409 PICKUP_DUPLICATE; an unknown outcome refetches so the parent sees the list. */
export function useAddPickup(studentId: string, callbacks: ProfileMutationCallbacks<PickupCreated> = {}) {
  const refresh = useRefreshProfile();
  return useMutation<PickupCreated, unknown, AddPickupRequest>({
    mutationFn: body => api.call(endpoints.profiles.addPickup, { path: { studentId }, body }),
    onSuccess: res => {
      callbacks.onSuccess?.(res);
      return refresh();
    },
    onError: e => {
      callbacks.onError?.(e);
      return isOutcomeUnknown(e) ? refresh() : undefined;
    },
  });
}

/** #106: remove a person. On 404 the person is already gone: the spec says refresh the list (callers treat it as done). */
export function useRemovePickup(studentId: string, callbacks: ProfileMutationCallbacks<void> = {}) {
  const refresh = useRefreshProfile();
  return useMutation<void, unknown, string>({
    mutationFn: pickupId => api.call(endpoints.profiles.removePickup, { path: { studentId, pickupId } }),
    onSuccess: () => {
      callbacks.onSuccess?.();
      return refresh();
    },
    onError: e => {
      callbacks.onError?.(e);
      return isOutcomeUnknown(e) || (isAppError(e) && e.status === 404) ? refresh() : undefined;
    },
  });
}
