// §6d calendar hook (spec-timetable-calendar.md #18). One request per month (spec #07); the neighbouring
// months are prefetched so prev/next feels instant, and the last month stays on screen while the next loads.
import { useEffect } from 'react';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/client';
import { endpoints } from '../../api/endpoints';
import { qk } from '../../api/queryKeys';
import { addMonths, monthRange, type MonthKey } from './month';
import { normalizeCalendarRange } from './normalize';

function monthQuery(studentId: string | null | undefined, month: MonthKey) {
  const { from, to } = monthRange(month);
  return {
    queryKey: qk.calendar.range(studentId ?? undefined, from, to),
    queryFn: async ({ signal }: { signal: AbortSignal }) =>
      normalizeCalendarRange(await api.call(endpoints.calendar.range, { query: { from, to, studentId: studentId ?? undefined }, signal })),
  };
}

/**
 * Students pass their own studentId, parents a child's (or `undefined` with `{ allChildren: true }`),
 * teachers `undefined` with `{ asTeacher: true }`.
 */
export function useCalendarMonth(
  studentId: string | null | undefined,
  month: MonthKey,
  opts: { asTeacher?: boolean; allChildren?: boolean } = {},
) {
  const client = useQueryClient();
  const enabled = !!month && (!!studentId || !!opts.asTeacher || !!opts.allChildren);
  const query = useQuery({ ...monthQuery(studentId, month), enabled, placeholderData: keepPreviousData });

  // Prefetch next to the main fetch. Reading `query.*` here would make TanStack's tracked props
  // re-render the caller only when that prop changes (an error would never show).
  useEffect(() => {
    if (!enabled) {
      return;
    }
    for (const m of [addMonths(month, -1), addMonths(month, 1)]) {
      client.prefetchQuery(monthQuery(studentId, m)).catch(() => undefined);
    }
  }, [client, enabled, month, studentId]);

  return query;
}
