// §6m agenda hook (spec-agenda-lessons.md #72, spec-screens #22). One Mon–Fri week per request. The spec
// asks to prefetch the previous week (the week arrows go back far more than forward); the next one is
// prefetched too so both arrows feel instant. The last week stays on screen while the next one loads.
import { useEffect, useRef } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/client';
import { endpoints } from '../../api/endpoints';
import { isAppError } from '../../api/errors';
import { fileUrlQueryOptions, getFileUrl, uploadFile, type LocalFile } from '../../api/files';
import { newIdempotencyKey } from '../../api/idempotency';
import { qk } from '../../api/queryKeys';
import { refreshAfterAction } from '../../api/refresh';
import type { SignAgendaResponse } from '../../api/types/agenda';
import { addSchoolDays, weekOf as weekContaining } from '../../utils/dates';

function weekQuery(studentId: string, weekOf: string) {
  return {
    queryKey: qk.agenda.week(studentId, weekOf),
    queryFn: ({ signal }: { signal: AbortSignal }) =>
      api.call(endpoints.agenda.forStudent, { path: { studentId }, query: { weekOf }, signal }),
  };
}

/** Any day of the week (normalised to its Monday, one cache entry per week). Students pass their own
 *  studentId, parents a child's. */
export function useAgendaWeek(studentId: string | null | undefined, day: string) {
  const client = useQueryClient();
  const weekOf = day ? weekContaining(day).start : day;
  const enabled = !!studentId && !!weekOf;
  const query = useQuery({ ...weekQuery(studentId ?? '', weekOf), enabled, placeholderData: keepPreviousData });

  // Prefetch next to the main fetch (reading `query.*` here would narrow TanStack's tracked props).
  useEffect(() => {
    if (!enabled || !studentId) {
      return;
    }
    for (const w of [addSchoolDays(weekOf, -7), addSchoolDays(weekOf, 7)]) {
      client.prefetchQuery(weekQuery(studentId, w)).catch(() => undefined);
    }
  }, [client, enabled, studentId, weekOf]);

  return query;
}

/** The signature image link (GET /files/{imageFileId}, cached while the link is fresh). */
export function useSignatureImage(imageFileId: string | undefined) {
  return useQuery({ ...fileUrlQueryOptions(imageFileId ?? ''), enabled: !!imageFileId });
}

/** The signature image for a screen: its link, and a retry that also covers a good link whose picture didn't load. */
export function useSignaturePicture(imageFileId: string | undefined) {
  const client = useQueryClient();
  const image = useSignatureImage(imageFileId);
  return {
    uri: image.data?.url,
    error: image.error ?? undefined,
    retry: () => {
      if (!imageFileId || !image.data) {
        image.refetch();
        return;
      }
      // There was a link and the picture still failed: refetch would give the same one from the cache.
      getFileUrl(imageFileId, { force: true })
        .then(fresh => client.setQueryData(qk.files.url(imageFileId), fresh))
        .catch(() => undefined);
    },
  };
}

export interface SignAgendaVars {
  dates: string[];
  /** The drawn signature as a PNG. The same drawing must give the same uri, so a retry doesn't upload it again. */
  signature: () => Promise<LocalFile>;
  signerName: string;
  noteToTeacher?: string;
}

export interface SignAgendaCallbacks {
  /** Mutation-level callbacks: they run even if the sheet was closed (unmounted) during the upload. */
  onSuccess?: (res: SignAgendaResponse) => void;
  onError?: (e: unknown) => void;
}

/**
 * #73, parents: upload the PNG, then sign the day(s). The Idempotency-Key stays the same while the request is the
 * same (a retry never signs twice) and changes with it, so an edited form is never answered with the old result.
 */
export function useSignAgenda(studentId: string, callbacks: SignAgendaCallbacks = {}) {
  const client = useQueryClient();
  const uploaded = useRef<{ uri: string; fileId: string } | null>(null);
  const attempt = useRef<{ body: string; key: string } | null>(null);

  return useMutation<SignAgendaResponse, unknown, SignAgendaVars>({
    mutationFn: async ({ dates, signature, signerName, noteToTeacher }) => {
      const file = await signature();
      if (uploaded.current?.uri !== file.uri) {
        uploaded.current = { uri: file.uri, fileId: (await uploadFile(file, 'signature')).fileId };
      }
      const note = noteToTeacher?.trim();
      const body = {
        dates,
        signatureFileId: uploaded.current.fileId,
        signerName: signerName.trim(),
        ...(note ? { noteToTeacher: note } : {}),
        confirmedRead: true as const,
      };
      const print = JSON.stringify(body);
      if (attempt.current?.body !== print) {
        attempt.current = { body: print, key: newIdempotencyKey() };
      }
      return api.call(endpoints.agenda.sign, { path: { studentId }, body, idempotencyKey: attempt.current.key });
    },
    onSuccess: res => {
      callbacks.onSuccess?.(res);
      return refreshAfterAction(client, qk.agenda.all);
    },
    onError: e => {
      callbacks.onError?.(e);
      // Signed in the meantime (the other parent, another phone): show the real state.
      return isAppError(e) && e.status === 409 ? refreshAfterAction(client, qk.agenda.all) : undefined;
    },
  });
}
