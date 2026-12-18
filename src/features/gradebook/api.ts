// §6i teacher gradebook hooks (spec-grades.md #41–#48, spec-screens #51–#55, C31). Teacher only.
// Every change refreshes the gradebook, My classes / Class detail (#107/#108 class average, published count) and
// the student grades (#39/#40: a teacher who is also a parent sees it), plus Home and the badges.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/client';
import { endpoints } from '../../api/endpoints';
import { isAppError } from '../../api/errors';
import { qk } from '../../api/queryKeys';
import { refreshAfterAction } from '../../api/refresh';
import type {
  AssessmentDetail,
  CreateAssessmentRequest,
  CreatedAssessment,
  ExportLink,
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
export function useClassGradebook(classId: string | undefined, termId?: string) {
  return useQuery({
    queryKey: qk.gradebook.forClass(classId ?? '', termId),
    queryFn: ({ signal }) =>
      api.call(endpoints.gradebook.forClass, { path: { classId: classId ?? '' }, query: { termId }, signal }),
    enabled: !!classId,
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

/** #42: a new draft. 409 TERM_LOCKED / DUPLICATE_TITLE, 422 WEIGHT_OVER_100. */
export function useCreateAssessment(classId: string) {
  const client = useQueryClient();
  return useMutation<CreatedAssessment, unknown, CreateAssessmentRequest>({
    mutationFn: body => api.call(endpoints.gradebook.createAssessment, { path: { classId }, body }),
    onSuccess: () => refreshGradebook(client),
    onError: e => refetchOnConflict(client, e),
  });
}

/** #44: any of title, type, termId, maxScore, weightPct. 422 MAX_BELOW_SCORE / WEIGHT_OVER_100, 409 TERM_LOCKED. */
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
 * everything is refetched. 422 SCORE_OUT_OF_RANGE, 409 TERM_LOCKED / CONCURRENT_EDIT (→ refetch).
 */
export function useSetScore(assessmentId: string) {
  const client = useQueryClient();
  return useMutation<SetScoreResponse, unknown, SetScoreVars>({
    mutationFn: ({ studentId, score, isAbsent, feedback }) =>
      api.call(endpoints.gradebook.setScore, {
        path: { id: assessmentId, studentId },
        body: { score: isAbsent ? null : score, isAbsent, feedback: feedback?.trim() ? feedback.trim() : null },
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

/** #47: publish (true) or move back to draft (false). 422 ASSESSMENT_NO_SCORES, 409 REPORT_CARDS_FINALISED. */
export function usePublishAssessment(id: string) {
  const client = useQueryClient();
  return useMutation<PublishAssessmentResponse, unknown, boolean>({
    mutationFn: publish => api.call(endpoints.gradebook.publish, { path: { id }, body: { publish } }),
    onSuccess: () => refreshGradebook(client),
    onError: e => refetchOnConflict(client, e),
  });
}

/** #48: a short-lived CSV link, fetched on tap (a GET used like an action, as the receipt link). */
export function useExportAssessment() {
  return useMutation<ExportLink, unknown, string>({
    networkMode: 'always',
    mutationFn: id => api.call(endpoints.gradebook.export, { path: { id }, query: { format: 'csv' } }),
  });
}
