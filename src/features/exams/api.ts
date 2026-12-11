// §6k exam timetable hook (spec-exams.md #56, spec-screens #19). S/P get the session shape, teachers the
// item list (`isStudentExamTimetable` tells them apart). "Add to calendar" and "Remind me" are local
// (services/deviceCalendar.ts, services/localReminders.ts): no request.
import { useQuery } from '@tanstack/react-query';
import { api } from '../../api/client';
import { endpoints } from '../../api/endpoints';
import { qk } from '../../api/queryKeys';

/** Students and parents pass a studentId; teachers `undefined` with `{ asTeacher: true }`. */
export function useExamTimetable(studentId: string | null | undefined, opts: { termId?: string; asTeacher?: boolean } = {}) {
  const { termId, asTeacher } = opts;
  return useQuery({
    queryKey: qk.exams.timetable(studentId ?? undefined, termId),
    queryFn: ({ signal }) => api.call(endpoints.exams.timetable, { query: { studentId: studentId ?? undefined, termId }, signal }),
    enabled: !!studentId || !!asTeacher,
  });
}
