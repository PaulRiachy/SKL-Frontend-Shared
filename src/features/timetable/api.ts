// §6d timetable hook (spec-timetable-calendar.md #17). One week per request, cached 1 h (spec #06).
import { useQuery } from '@tanstack/react-query';
import { api } from '../../api/client';
import { endpoints } from '../../api/endpoints';
import { qk } from '../../api/queryKeys';
import { rememberSubjectCodes } from '../../utils/subjectCodes';

export const TIMETABLE_STALE_MS = 60 * 60_000;

/**
 * `weekOf` must be a Monday (use `weekOf(date).start` from utils/dates). Students pass their own
 * studentId, parents the active child's; teachers pass `undefined` and `{ asTeacher: true }`.
 */
export function useTimetableWeek(studentId: string | null | undefined, weekOf: string, opts: { asTeacher?: boolean } = {}) {
  return useQuery({
    queryKey: qk.timetable.week(studentId ?? undefined, weekOf),
    queryFn: async ({ signal }) => {
      const week = await api.call(endpoints.timetable.week, { query: { studentId: studentId ?? undefined, weekOf }, signal });
      for (const day of week.days) {
        rememberSubjectCodes(day.periods.flatMap(p => (p.type === 'period' ? [{ name: p.subject, code: p.code }] : [])));
      }
      return week;
    },
    enabled: !!weekOf && (!!studentId || !!opts.asTeacher),
    staleTime: TIMETABLE_STALE_MS,
  });
}
