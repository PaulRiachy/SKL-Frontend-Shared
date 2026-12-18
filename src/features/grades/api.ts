// §6i grades hooks, student/parent side (spec-grades.md #39–#40, spec-screens #14–#15). Read-only: the
// averages are written by the server when a teacher publishes (C31 invalidates `qk.grades.all` then).
import { useQuery } from '@tanstack/react-query';
import { api } from '../../api/client';
import { endpoints } from '../../api/endpoints';
import { qk } from '../../api/queryKeys';
import { parseMention } from '../../utils/format';
import { rememberSubjectCodes } from '../../utils/subjectCodes';
import type { StudentGrades, SubjectGrades } from '../../api/types/grades';

/** The server writes mentions as labels ("Very good"); screens use the enum (C41). */
const withMentions = <T extends { mention?: unknown }>(row: T): T => ({ ...row, mention: parseMention(row.mention as string | null | undefined) ?? undefined });


/** #14: general average, trend and subjects. Students pass their own id, parents a child's. */
export function useStudentGrades(studentId: string | null | undefined, termId?: string) {
  return useQuery({
    queryKey: qk.grades.forStudent(studentId ?? '', termId),
    queryFn: async ({ signal }) => {
      const grades = await api.call(endpoints.grades.forStudent, { path: { studentId: studentId ?? '' }, query: { termId }, signal });
      rememberSubjectCodes(grades.subjects);
      return { ...withMentions(grades), subjects: grades.subjects.map(withMentions) } satisfies StudentGrades;
    },
    enabled: !!studentId,
  });
}

/** #15: one subject's published assessments. */
export function useSubjectGrades(studentId: string | null | undefined, subjectId: string | null | undefined, termId?: string) {
  return useQuery({
    queryKey: qk.grades.subject(studentId ?? '', subjectId ?? '', termId),
    queryFn: async ({ signal }): Promise<SubjectGrades> =>
      withMentions(
        await api.call(endpoints.grades.subject, {
          path: { studentId: studentId ?? '', subjectId: subjectId ?? '' },
          query: { termId },
          signal,
        }),
      ),
    enabled: !!studentId && !!subjectId,
  });
}
