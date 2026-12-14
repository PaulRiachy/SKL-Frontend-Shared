// §6l attendance hook (spec-attendance.md #68, spec-screens #25): term rate, counts and recent days.
// Parents also get `pendingAlerts` and can explain them (#71, spec-screens #26).
import { useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/client';
import { endpoints } from '../../api/endpoints';
import { isAppError } from '../../api/errors';
import { uploadFile, type LocalFile } from '../../api/files';
import { qk } from '../../api/queryKeys';
import { refreshAfterAction } from '../../api/refresh';
import type { ExcuseReason, ExcuseResponse } from '../../api/types/attendance';

/** termId omitted = the active term. */
export function useAttendance(studentId: string | null | undefined, termId?: string) {
  return useQuery({
    queryKey: qk.attendance.forStudent(studentId ?? '', termId),
    queryFn: ({ signal }) =>
      api.call(endpoints.attendance.forStudent, { path: { studentId: studentId ?? '' }, query: { termId }, signal }),
    enabled: !!studentId,
  });
}

export interface ExcuseVars {
  reasonCode?: ExcuseReason;
  note?: string;
  /** A doctor's note: uploaded first (purpose `excuse`). */
  file?: LocalFile;
}

export interface ExcuseCallbacks {
  onSuccess?: (res: ExcuseResponse) => void;
  onError?: (e: unknown) => void;
}

/** #71, parents: explain a late arrival or an absence. It can be sent again until the office has reviewed it. */
export function useExcuse(attendanceRecordId: string, callbacks: ExcuseCallbacks = {}) {
  const client = useQueryClient();
  const uploaded = useRef<{ uri: string; fileId: string } | null>(null);

  return useMutation<ExcuseResponse, unknown, ExcuseVars>({
    mutationFn: async ({ reasonCode, note, file }) => {
      if (file && uploaded.current?.uri !== file.uri) {
        uploaded.current = { uri: file.uri, fileId: (await uploadFile(file, 'excuse')).fileId };
      }
      const text = note?.trim();
      return api.call(endpoints.attendance.excuse, {
        path: { id: attendanceRecordId },
        body: {
          ...(reasonCode ? { reasonCode } : {}),
          ...(text ? { note: text } : {}),
          ...(file && uploaded.current ? { fileId: uploaded.current.fileId } : {}),
        },
      });
    },
    onSuccess: res => {
      callbacks.onSuccess?.(res);
      return refreshAfterAction(client, qk.attendance.all);
    },
    onError: e => {
      callbacks.onError?.(e);
      return isAppError(e) && e.status === 409 ? refreshAfterAction(client, qk.attendance.all) : undefined;
    },
  });
}
