// §6q parent–teacher meetings hooks, parents (spec-parent-services.md #98–#100, spec-screens #44 #45). The screens are in
// the Parent app (features/parent-services).
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/client';
import { endpoints } from '../../api/endpoints';
import { isAppError, isOutcomeUnknown } from '../../api/errors';
import { qk } from '../../api/queryKeys';
import { refreshAfterAction } from '../../api/refresh';
import type { Locale } from '../../api/types/common';
import type { BookMeetingRequest, BookMeetingResponse } from '../../api/types/meetings';

/** #44. The event's title and place come translated by the server, so the key carries the locale. */
export function useStudentMeetings(studentId: string | null | undefined, locale: Locale) {
  return useQuery({
    queryKey: qk.meetings.forStudent(studentId ?? '', locale),
    queryFn: ({ signal }) => api.call(endpoints.meetings.forStudent, { path: { studentId: studentId ?? '' }, signal }),
    enabled: !!studentId,
  });
}

/** The server's picture differs from ours: slot gone or booking closed (409), booking already cancelled (404). */
export function isMeetingOutdated(e: unknown): boolean {
  return isAppError(e) && (e.status === 409 || e.status === 404);
}

export interface MeetingCallbacks<Res, Vars> {
  /** Mutation-level callbacks: they run even if the sheet was closed (unmounted) while sending. */
  onSuccess?: (res: Res, vars: Vars) => void;
  onError?: (e: unknown, vars: Vars) => void;
}

/** A booking blocks the same time for the parent's other children too: every child's meetings are refetched. */
function useMeetingMutation<Res, Vars>(mutationFn: (vars: Vars) => Promise<Res>, callbacks: MeetingCallbacks<Res, Vars>) {
  const client = useQueryClient();
  const refresh = () => refreshAfterAction(client, qk.meetings.all, qk.calendar.all);
  return useMutation<Res, unknown, Vars>({
    mutationFn,
    onSuccess: (res, vars) => {
      callbacks.onSuccess?.(res, vars);
      return refresh();
    },
    onError: (e, vars) => {
      callbacks.onError?.(e, vars);
      return isMeetingOutdated(e) || isOutcomeUnknown(e) ? refresh() : undefined;
    },
  });
}

/** #99: books, or moves the child's booking with the same teacher. */
export function useBookMeeting(callbacks: MeetingCallbacks<BookMeetingResponse, BookMeetingRequest> = {}) {
  return useMeetingMutation((body: BookMeetingRequest) => api.call(endpoints.meetings.book, { body }), callbacks);
}

/** #100. Takes the booking id. */
export function useCancelMeeting(callbacks: MeetingCallbacks<void, string> = {}) {
  return useMeetingMutation((bookingId: string) => api.call(endpoints.meetings.cancel, { path: { bookingId } }), callbacks);
}
