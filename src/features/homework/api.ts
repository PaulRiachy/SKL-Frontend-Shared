// §6h homework hooks, student/parent side (spec-homework.md #30 #31 #34, spec-screens #12 #13).
// - The list is the whole term in one request; the chips filter on the phone (spec #30).
// - Hand-in = upload each file (POST /files, purpose `submission`) → POST /homework/{id}/submissions with
//   the fileIds and the screen's Idempotency-Key (one key per hand-in, spec §1.2). Files already uploaded
//   are not sent again when the user retries after a failed hand-in.
// - After a hand-in (or a 409 ALREADY_SUBMITTED, meaning another device won) the homework, agenda and
//   home/badge queries are refetched.
import { useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/client';
import { endpoints } from '../../api/endpoints';
import { isAppError } from '../../api/errors';
import { uploadFile, type LocalFile } from '../../api/files';
import { qk } from '../../api/queryKeys';
import type { HandInResponse } from '../../api/types/homework';

/** Students pass their own studentId, parents a child's. */
export function useStudentHomework(studentId: string | null | undefined, termId?: string) {
  return useQuery({
    queryKey: qk.homework.forStudent(studentId ?? '', termId),
    queryFn: ({ signal }) =>
      api.call(endpoints.homework.forStudent, { path: { studentId: studentId ?? '' }, query: { termId }, signal }),
    enabled: !!studentId,
  });
}

/** One homework (#31). Parents pass the child; students may pass their own id. */
export function useHomeworkDetail(homeworkId: string | null | undefined, studentId?: string | null) {
  return useQuery({
    queryKey: qk.homework.detail(homeworkId ?? '', studentId ?? undefined),
    queryFn: ({ signal }) =>
      api.call(endpoints.homework.detail, { path: { homeworkId: homeworkId ?? '' }, query: { studentId: studentId ?? undefined }, signal }),
    enabled: !!homeworkId,
  });
}

export interface HandInVars {
  files: LocalFile[];
  /** From `useIdempotencyKey()`: the same key for every retry of this hand-in. */
  idempotencyKey: string;
}

export type HandInPhase = 'idle' | 'uploading' | 'submitting';

export interface HandInProgress {
  phase: HandInPhase;
  /** Files uploaded so far / files to upload. */
  uploaded: number;
  total: number;
}

const IDLE: HandInProgress = { phase: 'idle', uploaded: 0, total: 0 };

export interface HandInCallbacks {
  /** Mutation-level callbacks: they run even if the sheet was closed (unmounted) during the upload. */
  onSuccess?: (res: HandInResponse) => void;
  onError?: (e: unknown) => void;
}

export function useHandIn(homeworkId: string, callbacks: HandInCallbacks = {}) {
  const client = useQueryClient();
  const [progress, setProgress] = useState<HandInProgress>(IDLE);
  // local uri → fileId: a retry after a failed hand-in reuses the uploads.
  const uploaded = useRef(new Map<string, string>());

  const refresh = () =>
    Promise.all([
      client.invalidateQueries({ queryKey: qk.homework.all }),
      client.invalidateQueries({ queryKey: qk.agenda.all }),
      client.invalidateQueries({ queryKey: qk.home.all }),
      client.invalidateQueries({ queryKey: qk.config.badgesAll() }),
    ]);

  const mutation = useMutation<HandInResponse, unknown, HandInVars>({
    mutationFn: async ({ files, idempotencyKey }) => {
      const total = files.length;
      setProgress({ phase: 'uploading', uploaded: 0, total });
      const fileIds: string[] = [];
      try {
        for (const f of files) {
          let id = uploaded.current.get(f.uri);
          if (!id) {
            id = (await uploadFile(f, 'submission')).fileId;
            uploaded.current.set(f.uri, id);
          }
          fileIds.push(id);
          setProgress({ phase: 'uploading', uploaded: fileIds.length, total });
        }
        setProgress({ phase: 'submitting', uploaded: total, total });
        return await api.call(endpoints.homework.handIn, { path: { homeworkId }, body: { fileIds }, idempotencyKey });
      } finally {
        setProgress(IDLE);
      }
    },
    onSuccess: res => {
      uploaded.current.clear();
      callbacks.onSuccess?.(res);
      return refresh();
    },
    onError: e => {
      callbacks.onError?.(e);
      if (isAppError(e) && e.code === 'ALREADY_SUBMITTED') {
        return refresh();
      }
      return undefined;
    },
  });

  return { ...mutation, progress };
}
