// §6o conduct hooks (spec-conduct.md #87, spec-screens #20). The summary covers the whole term; the
// chips filter on the phone. Parents acknowledge (#90) and reply (#91).
import { useRef } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/client';
import { endpoints } from '../../api/endpoints';
import { isAppError } from '../../api/errors';
import { newIdempotencyKey } from '../../api/idempotency';
import { qk } from '../../api/queryKeys';
import { refreshAfterAction } from '../../api/refresh';
import type {
  ConductClassNotes,
  ConductCreateRequest,
  ConductNote,
  ConductNoteType,
  ConductReplyResponse,
  ConductCreateResponse,
} from '../../api/types/conduct';

/** #20: a student's conduct grade, term summary and notes (default: the active term). */
export function useConductNotes(studentId: string | null | undefined, termId?: string) {
  return useQuery({
    queryKey: qk.conduct.forStudent(studentId ?? '', termId),
    queryFn: ({ signal }) =>
      api.call(endpoints.conduct.forStudent, { path: { studentId: studentId ?? '' }, query: { termId }, signal }),
    enabled: !!studentId,
  });
}

export type ConductFilter = 'all' | 'positive' | 'concern' | 'warning';

/** The chip a note belongs to: detentions are filed under Warnings (spec #20 rule). */
export function conductFilterOf(type: ConductNoteType): Exclude<ConductFilter, 'all'> {
  return type === 'detention' ? 'warning' : type;
}

export function filterConductNotes(items: ConductNote[], filter: ConductFilter): ConductNote[] {
  return filter === 'all' ? items : items.filter(n => conductFilterOf(n.type) === filter);
}

/** #90, parents: `mutate(noteId)`. Safe to repeat. A 409 (the other parent acknowledged) refetches, like #57/#73/#79. */
export function useAcknowledgeNote() {
  const client = useQueryClient();
  return useMutation<void, unknown, string>({
    mutationFn: id => api.call(endpoints.conduct.acknowledge, { path: { id } }),
    onSuccess: () => refreshAfterAction(client, qk.conduct.all),
    onError: e => (isAppError(e) && e.status === 409 ? refreshAfterAction(client, qk.conduct.all) : undefined),
  });
}

export interface ReplyCallbacks {
  onSuccess?: (res: ConductReplyResponse) => void;
  onError?: (e: unknown) => void;
}

/**
 * #91, parents: `mutate(text)`. The reply goes into the chat with the note's author and acknowledges the note.
 * The same text keeps its Idempotency-Key until it is sent, so a retry after a timeout never posts it twice.
 */
export function useReplyToNote(noteId: string, callbacks: ReplyCallbacks = {}) {
  const client = useQueryClient();
  const attempt = useRef<{ text: string; key: string } | null>(null);
  return useMutation<ConductReplyResponse, unknown, string>({
    mutationFn: input => {
      const text = input.trim();
      if (attempt.current?.text !== text) {
        attempt.current = { text, key: newIdempotencyKey() };
      }
      return api.call(endpoints.conduct.reply, { path: { id: noteId }, body: { text }, idempotencyKey: attempt.current.key });
    },
    onSuccess: res => {
      attempt.current = null;
      callbacks.onSuccess?.(res);
      return refreshAfterAction(client, qk.conduct.all, qk.messaging.all);
    },
    onError: e => {
      callbacks.onError?.(e);
      // The note changed on the server: show its real state.
      return isAppError(e) && e.status === 409 ? refreshAfterAction(client, qk.conduct.all) : undefined;
    },
  });
}

/** #70, teachers (#88): the own notes plus staff notes about homeroom students; one class or all (default term). */
export function useConductForClass(classId?: string, termId?: string) {
  return useQuery<ConductClassNotes>({
    placeholderData: keepPreviousData,
    queryKey: qk.conduct.forClass(classId, termId),
    queryFn: ({ signal }) => api.call(endpoints.conduct.forClass, { query: { classId, termId }, signal }),
  });
}

/** #71, teachers (#89): 422 field errors (type, category, text, studentId) land on the form; 403 for another class. */
export function useCreateConductNote() {
  const client = useQueryClient();
  return useMutation<ConductCreateResponse, unknown, ConductCreateRequest>({
    mutationFn: body => api.call(endpoints.conduct.create, { body }),
    // The student, parent, agenda and badge views of this child change too.
    onSuccess: () => refreshAfterAction(client, qk.conduct.all, qk.agenda.all, qk.config.badgesAll()),
  });
}
