// §6m agenda hook (spec-agenda-lessons.md #72, spec-screens #22). One Mon–Fri week per request. The spec
// asks to prefetch the previous week (the week arrows go back far more than forward); the next one is
// prefetched too so both arrows feel instant. The last week stays on screen while the next one loads.
import { useEffect } from 'react';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/client';
import { endpoints } from '../../api/endpoints';
import { fileUrlQueryOptions } from '../../api/files';
import { qk } from '../../api/queryKeys';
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
