// §6h homework hooks, student/parent side (spec-homework.md #30 #31 #34, spec-screens #12 #13).
// - The list is the whole term in one request; the chips filter on the phone (spec #30).
// - Hand-in = upload each file (POST /files, purpose `submission`) → POST /homework/{id}/submissions with
//   the fileIds and the screen's Idempotency-Key (one key per hand-in, spec §1.2). Files already uploaded
//   are not sent again when the user retries after a failed hand-in.
// - After a hand-in (or a 409 ALREADY_SUBMITTED, meaning another device won) the homework, agenda and
//   home/badge queries are refetched.
import { useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAttemptKey } from '../../api/idempotency';
import { api } from '../../api/client';
import { endpoints } from '../../api/endpoints';
import { isAppError } from '../../api/errors';
import { uploadFile, type LocalFile } from '../../api/files';
import { qk } from '../../api/queryKeys';
import { refreshAfterAction } from '../../api/refresh';
import type {
  ClassHomeworkList,
  CreateHomeworkRequest,
  CreateHomeworkResponse,
  HandInResponse,
  RemindRequest,
  RemindResponse,
  ReviewSubmissionRequest,
  ReviewSubmissionResponse,
  StudentSubmission,
  TeacherHomeworkDetail,
} from '../../api/types/homework';

/** Students pass their own studentId, parents a child's. */
export function useStudentHomework(studentId: string | null | undefined, termId?: string) {
  return useQuery({
    queryKey: qk.homework.forStudent(studentId ?? '', termId),
    queryFn: ({ signal }) =>
      api.call(endpoints.homework.forStudent, { path: { studentId: studentId ?? '' }, query: { termId }, signal }),
    enabled: !!studentId,
  });
}

/** One homework (#31). Parents pass the child; students may pass their own id. */
export function useHomeworkDetail(homeworkId: string | null | undefined, studentId?: string | null) {
  return useQuery({
    queryKey: qk.homework.detail(homeworkId ?? '', studentId ?? undefined),
    queryFn: ({ signal }) =>
      api.call(endpoints.homework.detail, { path: { homeworkId: homeworkId ?? '' }, query: { studentId: studentId ?? undefined }, signal }),
    enabled: !!homeworkId,
  });
}

export interface HandInVars {
  files: LocalFile[];
  /** From `useIdempotencyKey()`: the same key for every retry of this hand-in. */
  idempotencyKey: string;
}

export type HandInPhase = 'idle' | 'uploading' | 'submitting';

export interface HandInProgress {
  phase: HandInPhase;
  /** Files uploaded so far / files to upload. */
  uploaded: number;
  total: number;
}

const IDLE: HandInProgress = { phase: 'idle', uploaded: 0, total: 0 };

export interface HandInCallbacks {
  /** Mutation-level callbacks: they run even if the sheet was closed (unmounted) during the upload. */
  onSuccess?: (res: HandInResponse) => void;
  onError?: (e: unknown) => void;
}

export function useHandIn(homeworkId: string, callbacks: HandInCallbacks = {}) {
  const client = useQueryClient();
  const [progress, setProgress] = useState<HandInProgress>(IDLE);
  // local uri → fileId: a retry after a failed hand-in reuses the uploads.
  const uploaded = useRef(new Map<string, string>());

  const refresh = () =>
    Promise.all([
      client.invalidateQueries({ queryKey: qk.homework.all }),
      client.invalidateQueries({ queryKey: qk.agenda.all }),
      client.invalidateQueries({ queryKey: qk.home.all }),
      client.invalidateQueries({ queryKey: qk.config.badgesAll() }),
    ]);

  const mutation = useMutation<HandInResponse, unknown, HandInVars>({
    mutationFn: async ({ files, idempotencyKey }) => {
      const total = files.length;
      setProgress({ phase: 'uploading', uploaded: 0, total });
      const fileIds: string[] = [];
      try {
        for (const f of files) {
          let id = uploaded.current.get(f.uri);
          if (!id) {
            id = (await uploadFile(f, 'submission')).fileId;
            uploaded.current.set(f.uri, id);
          }
          fileIds.push(id);
          setProgress({ phase: 'uploading', uploaded: fileIds.length, total });
        }
        setProgress({ phase: 'submitting', uploaded: total, total });
        return await api.call(endpoints.homework.handIn, { path: { homeworkId }, body: { fileIds }, idempotencyKey });
      } finally {
        setProgress(IDLE);
      }
    },
    onSuccess: res => {
      uploaded.current.clear();
      callbacks.onSuccess?.(res);
      return refresh();
    },
    onError: e => {
      callbacks.onError?.(e);
      if (isAppError(e) && e.code === 'ALREADY_SUBMITTED') {
        return refresh();
      }
      return undefined;
    },
  });

  return { ...mutation, progress };
}

// ---- Teacher side (C33, spec #31 T #32 #33 #35–#38, screens #58–#61) --------------------------------------
// Every change refreshes the teacher's lists and the students' homework (the student sees the mark, the redo
// reason or the reminder at once), plus Home, the agenda and the badges.

function refreshHomework(client: ReturnType<typeof useQueryClient>) {
  return refreshAfterAction(client, qk.homework.all, qk.agenda.all, qk.teacherClasses.all);
}

/** #32: one class's homework, newest due date first. */
export function useClassHomework(classId: string | undefined) {
  return useQuery<ClassHomeworkList>({
    queryKey: qk.homework.forClass(classId ?? ''),
    queryFn: ({ signal }) => api.call(endpoints.homework.forClass, { path: { classId: classId ?? '' }, signal }),
    enabled: !!classId,
  });
}

/** #31 T: counts and one row per student. */
export function useTeacherHomework(homeworkId: string | undefined) {
  return useQuery<TeacherHomeworkDetail>({
    queryKey: qk.homework.teacherDetail(homeworkId ?? ''),
    queryFn: ({ signal }) => api.call(endpoints.homework.teacherDetail, { path: { homeworkId: homeworkId ?? '' }, signal }),
    enabled: !!homeworkId,
  });
}

/** #35: one student's hand-in (files, mark, history). `enabled` is false while the #61 sheet is closed. */
export function useStudentSubmission(homeworkId: string | undefined, studentId: string | undefined, enabled = true) {
  return useQuery<StudentSubmission>({
    queryKey: qk.homework.studentSubmission(homeworkId ?? '', studentId ?? ''),
    queryFn: ({ signal }) =>
      api.call(endpoints.homework.studentSubmission, { path: { homeworkId: homeworkId ?? '', studentId: studentId ?? '' }, signal }),
    enabled: enabled && !!homeworkId && !!studentId,
  });
}

/** #33: 201 with the homework detail, 422 field errors (title, dueDate, maxMark, subjectId). */
export interface CreateHomeworkVars extends Omit<CreateHomeworkRequest, 'attachmentFileIds'> {
  /** Picked files: uploaded first (purpose `homework`), then their ids go in the body. */
  files?: LocalFile[];
}

export function useCreateHomework() {
  const client = useQueryClient();
  const keyFor = useAttemptKey();
  // local uri → fileId: a retry after a failed create reuses the uploads.
  const uploaded = useRef(new Map<string, string>());
  return useMutation<CreateHomeworkResponse, unknown, CreateHomeworkVars>({
    mutationFn: async ({ files, ...rest }) => {
      const attachmentFileIds: string[] = [];
      for (const f of files ?? []) {
        let id = uploaded.current.get(f.uri);
        if (!id) {
          id = (await uploadFile(f, 'homework')).fileId;
          uploaded.current.set(f.uri, id);
        }
        attachmentFileIds.push(id);
      }
      const body: CreateHomeworkRequest = { ...rest, ...(attachmentFileIds.length ? { attachmentFileIds } : {}) };
      return api.call(endpoints.homework.create, { body, idempotencyKey: keyFor(body) });
    },
    onSuccess: () => refreshHomework(client),
  });
}

/** C43: delete a homework nobody handed in (204). 409 HOMEWORK_HAS_SUBMISSIONS otherwise. There is no edit. */
export function useDeleteHomework(homeworkId: string) {
  const client = useQueryClient();
  return useMutation<void, unknown, void>({
    mutationFn: () => api.call(endpoints.homework.delete, { path: { homeworkId } }),
    onSuccess: () => {
      client.removeQueries({ queryKey: qk.homework.teacherDetail(homeworkId) });
      return refreshHomework(client);
    },
  });
}

/** #36: mark + feedback; can be updated later. 422 SCORE_OUT_OF_RANGE. */
export function useReviewSubmission(submissionId: string) {
  const client = useQueryClient();
  return useMutation<ReviewSubmissionResponse, unknown, ReviewSubmissionRequest>({
    mutationFn: body => api.call(endpoints.homework.review, { path: { submissionId }, body }),
    onSuccess: () => refreshHomework(client),
  });
}

/** #37: archives the hand-in; the student can hand in again. 409 when nothing was handed in. */
export function useRequestRedo(submissionId: string) {
  const client = useQueryClient();
  return useMutation<unknown, unknown, { reason: string }>({
    mutationFn: body => api.call(endpoints.homework.requestRedo, { path: { submissionId }, body }),
    onSuccess: () => refreshHomework(client),
  });
}

/** #38: omit studentIds = everyone pending. 202; 409 NONE_PENDING, 429 limit. */
export function useRemindHomework(homeworkId: string) {
  const client = useQueryClient();
  return useMutation<RemindResponse, unknown, RemindRequest>({
    mutationFn: body => api.call(endpoints.homework.remind, { path: { homeworkId }, body }),
    onSuccess: () => refreshHomework(client),
  });
}
