// §6o conduct hooks (spec-conduct.md #87, spec-screens #20). The summary covers the whole term; the
// chips filter on the phone. Parent acknowledge/reply (#90/#91) land with C24/C25.
import { useQuery } from '@tanstack/react-query';
import { api } from '../../api/client';
import { endpoints } from '../../api/endpoints';
import { qk } from '../../api/queryKeys';
import type { ConductNote, ConductNoteType } from '../../api/types/conduct';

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
