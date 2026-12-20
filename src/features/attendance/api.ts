// §6l attendance hook (spec-attendance.md #68, spec-screens #25): term rate, counts and recent days.
// Parents also get `pendingAlerts` and can explain them (#71, spec-screens #26).
// Teachers take the roll call per period (#69 GET / #70 PUT, spec-screens #50, C30).
import { useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/client';
import { endpoints } from '../../api/endpoints';
import { isAppError } from '../../api/errors';
import { uploadFile, type LocalFile } from '../../api/files';
import { qk } from '../../api/queryKeys';
import { refreshAfterAction } from '../../api/refresh';
import type {
  ExcuseReason,
  ExcuseResponse,
  SaveRollCallEntry,
  SaveRollCallResponse,
} from '../../api/types/attendance';

/** termId omitted = the active term. */
export function useAttendance(studentId: string | null | undefined, termId?: string) {
  return useQuery({
    queryKey: qk.attendance.forStudent(studentId ?? '', termId),
    queryFn: ({ signal }) =>
      api.call(endpoints.attendance.forStudent, { path: { studentId: studentId ?? '' }, query: { termId }, signal }),
    enabled: !!studentId,
    // The backend's pendingAlerts carry no excuseStatus: an alert without one has no excuse yet.
    select: summary =>
      summary.pendingAlerts
        ? { ...summary, pendingAlerts: summary.pendingAlerts.map(a => ({ ...a, excuseStatus: a.excuseStatus ?? 'pending' })) }
        : summary,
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

/** #69, teachers: one class, one date (YYYY-MM-DD), one period (bell number). Disabled until all three are known. */
export function useRollCall(classId: string | undefined, date: string | undefined, period: number | undefined) {
  return useQuery({
    queryKey: qk.attendance.rollCall(classId ?? '', date ?? '', period ?? 0),
    queryFn: ({ signal }) =>
      api.call(endpoints.attendance.rollCall, {
        path: { classId: classId ?? '' },
        query: { date: date ?? '', period: period ?? 0 },
        signal,
      }),
    enabled: !!classId && !!date && !!period,
  });
}

export interface SaveRollCallVars {
  classId: string;
  date: string;
  period: number;
  entries: SaveRollCallEntry[];
}

/**
 * #70, teachers: save (or update) one period's roll call. 422 ATTENDANCE_FUTURE_PERIOD before the bell. Refreshes the
 * roll call, the class rosters (#107/#108 today's status), Home (#16 "attendance done") and the badges.
 */
export function useSaveRollCall() {
  const client = useQueryClient();
  return useMutation<SaveRollCallResponse, unknown, SaveRollCallVars>({
    mutationFn: ({ classId, date, period, entries }) =>
      api.call(endpoints.attendance.saveRollCall, {
        path: { classId },
        query: { date, period },
        body: { entries },
      }),
    onSuccess: () => refreshAfterAction(client, qk.attendance.all, qk.teacherClasses.all),
  });
}
