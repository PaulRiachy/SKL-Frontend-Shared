// §6m teacher agenda hooks (spec-agenda-lessons.md #74–#76; spec-screens #62–#64; C34). Teachers only.
// A change refreshes every agenda (parents see the note, the topic and the homework), the lesson log and Home.
import { useCallback, useEffect } from 'react';
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useAttemptKey } from '../../api/idempotency';
import { api } from '../../api/client';
import { isEndpointAvailable } from '../../api/availability';
import { endpoints } from '../../api/endpoints';
import { qk } from '../../api/queryKeys';
import { refreshAfterAction } from '../../api/refresh';
import type {
  AddAgendaNoteRequest,
  AddAgendaNoteResponse,
  CreateAgendaEntryRequest,
  CreateAgendaEntryResponse,
  ClassAgendaWeek,
  ClassAgendaWeekWire,
  RemindUnsignedRequest,
  RemindUnsignedResponse,
} from '../../api/types/agenda';
import { addSchoolDays, beirutDay, weekOf as weekContaining } from '../../utils/dates';
import { useNow } from '../../hooks/useNow';
import { useCourse } from '../teacherClasses/api';
import { toClassAgendaWeek } from './classAgendaWire';

function weekQuery(classId: string, weekOf: string) {
  return {
    queryKey: qk.agenda.classWeek(classId, weekOf),
    queryFn: ({ signal }: { signal: AbortSignal }) =>
      api.call(endpoints.agenda.forClass, {
        path: { classId },
        query: { weekOf },
        signal,
      }),
  };
}

/** #74: one Mon–Fri week of a class (any day of it works). The last week stays on screen while the next loads. */
export function useClassAgenda(classId: string | undefined, day: string) {
  const client = useQueryClient();
  const weekOf = day ? weekContaining(day).start : day;
  const enabled = !!classId && !!weekOf && isEndpointAvailable(endpoints.agenda.forClass);
  const { courses } = useCourse(classId);
  const today = beirutDay(useNow());
  // The cache holds the wire shape (so prefetching stays cheap); the screens get `ClassAgendaWeek`.
  const select = useCallback(
    (wire: ClassAgendaWeekWire): ClassAgendaWeek =>
      toClassAgendaWeek(wire, {
        today,
        mine: courses.map(c => ({ subjectName: c.subjectName, subjectCode: c.subjectCode })),
      }),
    [courses, today],
  );
  const query = useQuery({
    ...weekQuery(classId ?? '', weekOf),
    enabled,
    placeholderData: keepPreviousData,
    select,
  });

  useEffect(() => {
    if (!enabled || !classId) {
      return;
    }
    for (const w of [addSchoolDays(weekOf, -7), addSchoolDays(weekOf, 7)]) {
      client.prefetchQuery(weekQuery(classId, w)).catch(() => undefined);
    }
  }, [client, enabled, classId, weekOf]);

  return query;
}

function refresh(client: ReturnType<typeof useQueryClient>) {
  return refreshAfterAction(client, qk.agenda.all, qk.lessonLog.all);
}

/** #63 (C43): lesson + homework + parent note + remark in ONE call. 201; idempotent (a retry replays). */
export function useCreateAgendaEntry(classId: string) {
  const client = useQueryClient();
  const keyFor = useAttemptKey();
  return useMutation<CreateAgendaEntryResponse, unknown, CreateAgendaEntryRequest>({
    mutationFn: body =>
      api.call(endpoints.agenda.createEntry, { path: { classId }, body, idempotencyKey: keyFor(body) }),
    onSuccess: async () => {
      await refresh(client);
      await client.invalidateQueries({ queryKey: qk.homework.all });
      await client.invalidateQueries({ queryKey: qk.conduct.all });
    },
  });
}

/** #75: 201. The "Add entry" sheet calls this only when the note is filled in. */
export function useAddAgendaNote(classId: string) {
  const client = useQueryClient();
  const keyFor = useAttemptKey();
  return useMutation<AddAgendaNoteResponse, unknown, AddAgendaNoteRequest>({
    mutationFn: body =>
      api.call(endpoints.agenda.addNote, { path: { classId }, body, idempotencyKey: keyFor(body) }),
    onSuccess: () => refresh(client),
  });
}

/** #76: homeroom only, past days; omit studentIds = every unsigned parent. 202; 409 NOTHING_TO_REMIND; 429. */
export function useRemindUnsigned(classId: string) {
  const client = useQueryClient();
  return useMutation<RemindUnsignedResponse, unknown, RemindUnsignedRequest>({
    mutationFn: body =>
      api.call(endpoints.agenda.remind, { path: { classId }, body }),
    onSuccess: () => refresh(client),
  });
}
