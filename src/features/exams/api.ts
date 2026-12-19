// §6k exam timetable hook (spec-exams.md #56, spec-screens #19). S/P get the session shape, teachers the
// item list (`isStudentExamTimetable` tells them apart). "Add to calendar" and "Remind me" are local
// (services/deviceCalendar.ts, services/localReminders.ts): no request.
import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { api } from '../../api/client';
import { isEndpointAvailable } from '../../api/availability';
import { endpoints } from '../../api/endpoints';
import { uploadFile, type LocalFile } from '../../api/files';
import { qk } from '../../api/queryKeys';
import { refreshAfterAction } from '../../api/refresh';
import type {
  AutoGradeResponse,
  CreateExamRequest,
  PublishExamResponse,
  SaveExamResponse,
  SwapDecisionBody,
  SwapRequest,
  SwapRequestBody,
  UpdateExamRequest,
  UploadPaperResponse,
} from '../../api/types/exams';

/** Students and parents pass a studentId; teachers `undefined` with `{ asTeacher: true }`. */
export function useExamTimetable(studentId: string | null | undefined, opts: { termId?: string; asTeacher?: boolean } = {}) {
  const { termId, asTeacher } = opts;
  return useQuery({
    queryKey: qk.exams.timetable(studentId ?? undefined, termId),
    queryFn: ({ signal }) => api.call(endpoints.exams.timetable, { query: { studentId: studentId ?? undefined, termId }, signal }),
    enabled: !!studentId || !!asTeacher,
  });
}

// ── Teacher side (C37, ADR-045): #57–#67. Every change refetches the exam lists and the badges. ──────────────
const refreshExams = (client: QueryClient) =>
  refreshAfterAction(client, qk.exams.all, qk.invigilation.all, qk.calendar.all);

/** #62: the teacher's exams of a term (default: the active term). */
export function useTeacherExams(termId?: string) {
  return useQuery({
    queryKey: qk.exams.teacherList(termId),
    queryFn: ({ signal }) => api.call(endpoints.exams.list, { query: { termId }, signal }),
  });
}

/** #64 */
export function useTeacherExam(id: string | undefined) {
  return useQuery({
    queryKey: qk.exams.detail(id ?? ''),
    queryFn: ({ signal }) => api.call(endpoints.exams.detail, { path: { id: id ?? '' }, signal }),
    enabled: !!id,
  });
}

/** #67: always empty until students' answers exist (open item O-1). */
export function useExamSubmissions(id: string | undefined) {
  return useQuery({
    queryKey: qk.exams.submissions(id ?? ''),
    queryFn: ({ signal }) => api.call(endpoints.exams.submissions, { path: { id: id ?? '' }, signal }),
    enabled: !!id && isEndpointAvailable(endpoints.exams.submissions),
  });
}

export interface CreateExamVars extends Omit<CreateExamRequest, 'fileIds'> {
  /** Set to edit a draft (PUT); term and course stay as they were (C44). */
  examId?: string;
  /** The exam document (purpose examPaper) and the answer key, uploaded first. */
  paper?: LocalFile | null;
  answerKey?: LocalFile | null;
}

/** #63 (new) or the draft edit (`examId`, C44): uploads the files (if any), then POST /exams or PUT /exams/{id}. 422 field errors land on the form. */
export function useCreateExam() {
  const client = useQueryClient();
  return useMutation<SaveExamResponse, unknown, CreateExamVars>({
    mutationFn: async ({ examId, paper, answerKey, ...body }) => {
      const fileIds: string[] = [];
      if (paper) {
        fileIds.push((await uploadFile(paper, 'examPaper')).fileId);
      }
      if (answerKey) {
        fileIds.push((await uploadFile(answerKey, 'answerKey')).fileId);
      }
      const payload: CreateExamRequest & UpdateExamRequest = { ...body, ...(fileIds.length ? { fileIds } : {}) };
      return examId
        ? api.call(endpoints.exams.update, { path: { id: examId }, body: payload })
        : api.call(endpoints.exams.create, { body: payload });
    },
    onSuccess: () => refreshExams(client),
  });
}

/** #65 */
export function usePublishExam(id: string) {
  const client = useQueryClient();
  return useMutation<PublishExamResponse, unknown, void>({
    mutationFn: () => api.call(endpoints.exams.publish, { path: { id } }),
    onSuccess: () => refreshExams(client),
  });
}

/** #66 */
export function useAutoGradeExam(id: string) {
  const client = useQueryClient();
  return useMutation<AutoGradeResponse, unknown, void>({
    mutationFn: () => api.call(endpoints.exams.autoGrade, { path: { id } }),
    onSuccess: () => refreshExams(client),
  });
}

/** #57 */
export function useInvigilations(termId?: string) {
  return useQuery({
    queryKey: qk.invigilation.mine(termId),
    queryFn: ({ signal }) => api.call(endpoints.invigilation.mine, { query: { termId }, signal }),
  });
}

/** #58: upload both PDFs (purposes examPaper, answerKey), then POST the ids. 409 ALREADY_SUBMITTED. */
export function useUploadPaper(examSessionItemId: string) {
  const client = useQueryClient();
  return useMutation<UploadPaperResponse, unknown, { paper: LocalFile; answerKey: LocalFile }>({
    mutationFn: async ({ paper, answerKey }) => {
      const paperFileId = (await uploadFile(paper, 'examPaper')).fileId;
      const answerKeyFileId = (await uploadFile(answerKey, 'answerKey')).fileId;
      return api.call(endpoints.exams.uploadPaper, { path: { itemId: examSessionItemId }, body: { paperFileId, answerKeyFileId } });
    },
    onSuccess: () => refreshExams(client),
  });
}

/** #59: colleagues the duty can be swapped with. */
export function useSwapCandidates(dutyId: string | undefined) {
  return useQuery({
    queryKey: qk.invigilation.swapCandidates(dutyId ?? ''),
    queryFn: ({ signal }) => api.call(endpoints.invigilation.swapCandidates, { path: { dutyId: dutyId ?? '' }, signal }),
    enabled: !!dutyId,
  });
}

/** #60 (new request) or #61 (edit the pending one: pass `swapId`). */
export function useRequestSwap(dutyId: string) {
  const client = useQueryClient();
  return useMutation<SwapRequest, unknown, SwapRequestBody & { swapId?: string }>({
    mutationFn: ({ swapId, ...body }) =>
      swapId
        ? api.call(endpoints.invigilation.updateSwap, { path: { id: swapId }, body })
        : api.call(endpoints.invigilation.requestSwap, { path: { dutyId }, body }),
    onSuccess: () => refreshExams(client),
  });
}

/** C44: my swap requests, `{incoming, outgoing}`. */
export function useMySwaps() {
  return useQuery({
    queryKey: qk.invigilation.mySwaps(),
    queryFn: ({ signal }) => api.call(endpoints.invigilation.mySwaps, { signal }),
  });
}

/** C44: the colleague accepts or refuses (sends the revision they saw). 409 when it changed meanwhile. */
export function useDecideSwap(id: string) {
  const client = useQueryClient();
  return useMutation<SwapRequest, unknown, SwapDecisionBody>({
    mutationFn: body => api.call(endpoints.invigilation.decideSwap, { path: { id }, body }),
    onSuccess: () => refreshExams(client),
  });
}

/** C44: the owner withdraws a pending request. */
export function useCancelSwap(id: string) {
  const client = useQueryClient();
  return useMutation<SwapRequest, unknown, void>({
    mutationFn: () => api.call(endpoints.invigilation.cancelSwap, { path: { id } }),
    onSuccess: () => refreshExams(client),
  });
}
