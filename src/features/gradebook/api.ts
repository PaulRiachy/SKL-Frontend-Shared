// §6i teacher gradebook hooks (spec-grades.md #41–#48, spec-screens #51–#55, C31). Teacher only.
// Every change refreshes the gradebook, My classes / Class detail (#107/#108 class average, published count) and
// the student grades (#39/#40: a teacher who is also a parent sees it), plus Home and the badges.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/client';
import { endpoints } from '../../api/endpoints';
import { isAppError } from '../../api/errors';
import { qk } from '../../api/queryKeys';
import { refreshAfterAction } from '../../api/refresh';
import { parseMention } from '../../utils/format';
import type {
  AssessmentDetail,
  CreateAssessmentRequest,
  CreatedAssessment,
  ExportedCsv,
  PublishAssessmentResponse,
  SetScoreRequest,
  SetScoreResponse,
  UpdateAssessmentRequest,
  UpdatedAssessment,
} from '../../api/types/grades';

function refreshGradebook(client: ReturnType<typeof useQueryClient>) {
  return refreshAfterAction(client, qk.gradebook.all, qk.teacherClasses.all, qk.grades.all);
}

/** A 409 means the server's copy moved on (locked term, someone else's edit): fetch it again. */
function refetchOnConflict(client: ReturnType<typeof useQueryClient>, e: unknown) {
  return isAppError(e) && e.status === 409 ? refreshGradebook(client) : undefined;
}

/** #41: both tabs and the #52 breakdown sheet. termId omitted = the active term. */
export function useClassGradebook(classId: string | undefined, classCourseId: string | undefined, termId?: string) {
  return useQuery({
    queryKey: qk.gradebook.forClass(classId ?? '', classCourseId ?? '', termId),
    // The server writes mentions as labels ("Very good"); screens use the enum.
    queryFn: async ({ signal }) => {
      const data = await api.call(endpoints.gradebook.forClass, {
        path: { classId: classId ?? '' },
        query: { classCourseId: classCourseId ?? '', termId },
        signal,
      });
      return {
        ...data,
        mention: parseMention(data.mention),
        students: data.students.map(s => ({ ...s, mention: parseMention(s.mention) })),
      };
    },
    enabled: !!classId && !!classCourseId,
  });
}

/** #43: one assessment with every student's score. */
export function useAssessment(id: string | undefined) {
  return useQuery({
    queryKey: qk.gradebook.assessment(id ?? ''),
    queryFn: ({ signal }) => api.call(endpoints.gradebook.assessment, { path: { id: id ?? '' }, signal }),
    enabled: !!id,
  });
}

/** #42: a new draft; the body names the course (`classCourseId`). 409 TERM_LOCKED / ASSESSMENT_TITLE_EXISTS, 422 ASSESSMENT_WEIGHT_BUDGET_EXCEEDED / ASSESSMENT_ACTIVE_TERM_REQUIRED. */
export function useCreateAssessment(classId: string) {
  const client = useQueryClient();
  return useMutation<CreatedAssessment, unknown, CreateAssessmentRequest>({
    mutationFn: body => api.call(endpoints.gradebook.createAssessment, { path: { classId }, body }),
    onSuccess: () => refreshGradebook(client),
    onError: e => refetchOnConflict(client, e),
  });
}

/** #44: any of title, type, termId, maxScore, weightPct. 422 MAX_BELOW_SCORE / ASSESSMENT_WEIGHT_BUDGET_EXCEEDED, 409 TERM_LOCKED. */
export function useUpdateAssessment(id: string) {
  const client = useQueryClient();
  return useMutation<UpdatedAssessment, unknown, UpdateAssessmentRequest>({
    mutationFn: body => api.call(endpoints.gradebook.updateAssessment, { path: { id }, body }),
    onSuccess: () => refreshGradebook(client),
    onError: e => refetchOnConflict(client, e),
  });
}

/** #45: drafts only (409 NOT_A_DRAFT). The detail query is dropped, not refetched (it would 404). */
export function useDeleteAssessment(id: string) {
  const client = useQueryClient();
  return useMutation<void, unknown, void>({
    mutationFn: () => api.call(endpoints.gradebook.deleteAssessment, { path: { id } }),
    onSuccess: () => {
      client.removeQueries({ queryKey: qk.gradebook.assessment(id) });
      return refreshGradebook(client);
    },
    onError: e => refetchOnConflict(client, e),
  });
}

export interface SetScoreVars extends SetScoreRequest {
  studentId: string;
}

/**
 * #46: one student's score. The detail is patched at once from the answer (the row and the class average), then
 * everything is refetched. 422 SCORE_OUT_OF_RANGE, 409 TERM_LOCKED / SCORE_CONFLICT (→ refetch).
 */
export function useSetScore(assessmentId: string) {
  const client = useQueryClient();
  return useMutation<SetScoreResponse, unknown, SetScoreVars>({
    mutationFn: ({ studentId, score, isAbsent, feedback, editToken }) =>
      api.call(endpoints.gradebook.setScore, {
        path: { id: assessmentId, studentId },
        body: { score: isAbsent ? null : score, isAbsent, feedback: feedback?.trim() ? feedback.trim() : null, editToken },
      }),
    onSuccess: (res, vars) => {
      client.setQueryData<AssessmentDetail>(qk.gradebook.assessment(assessmentId), old => {
        if (!old) {
          return old;
        }
        const scores = old.scores.map(s =>
          s.studentId === vars.studentId
            ? {
                ...s,
                score: vars.isAbsent ? null : vars.score,
                isAbsent: vars.isAbsent,
                feedback: vars.feedback?.trim() ? vars.feedback.trim() : null,
              }
            : s,
        );
        return {
          ...old,
          scores,
          classAverage: res.updatedAssessmentAvg,
          gradedCount: scores.filter(s => !s.isAbsent && s.score != null).length,
        };
      });
      return refreshGradebook(client);
    },
    onError: e => refetchOnConflict(client, e),
  });
}

/** #47: publish (true) or move back to draft (false). 422 ASSESSMENT_NO_SCORES, 409 REPORT_CARD_LOCKED. */
export function usePublishAssessment(id: string) {
  const client = useQueryClient();
  return useMutation<PublishAssessmentResponse, unknown, boolean>({
    mutationFn: publish => api.call(endpoints.gradebook.publish, { path: { id }, body: { publish } }),
    onSuccess: () => refreshGradebook(client),
    onError: e => refetchOnConflict(client, e),
  });
}

/** #48 (C43): the CSV itself, fetched on tap (a GET used like an action). The name is built from `fileName`. */
export function useExportAssessment() {
  return useMutation<ExportedCsv, unknown, { id: string; fileName: string }>({
    networkMode: 'always',
    mutationFn: async ({ id, fileName }) => {
      const text = await api.call(endpoints.gradebook.export, { path: { id }, query: { format: 'csv' } });
      return { name: fileName.endsWith('.csv') ? fileName : `${fileName}.csv`, text };
    },
  });
}
