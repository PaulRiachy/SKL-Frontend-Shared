// §6n class-material hooks, student/parent side (spec-materials-library.md #79 #80, spec-screens #27 #28).
// - useMaterials: the first cursor feed. view=lessons pages with `before` = the previous page's nextBefore
//   (20 lessons per page); revision and textbooks come in one page (nextBefore absent → no next page).
// - markViewed is fire and forget (spec #80): the "new" dot goes at once (cache patch), the server call
//   never surfaces an error. Offline, the id waits in store/pendingViews and is sent when back online.
// Teacher previews are never sent: the teacher's viewer items carry no materialId (C35).
// Teacher side (#81–#85, C35): useClassMaterials, useCreateMaterial (uploads the file first), useUpdateMaterial,
// useRemoveMaterial, useMaterialViews. Every change refetches the class list, the student feeds and the badges.
import {
  keepPreviousData,
  onlineManager,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
  type QueryClient,
} from '@tanstack/react-query';
import { useCallback } from 'react';
import { api } from '../../api/client';
import { endpoints } from '../../api/endpoints';
import { uploadFile, type LocalFile } from '../../api/files';
import { qk } from '../../api/queryKeys';
import { refreshAfterAction } from '../../api/refresh';
import type {
  ClassMaterialsResponse,
  CreateMaterialRequest,
  CreateMaterialResponse,
  MaterialItem,
  MaterialsResponse,
  MaterialsView,
  MaterialViewsResponse,
  UpdateMaterialRequest,
  UpdateMaterialResponse,
} from '../../api/types/materials';
import { pendingViews } from '../../store/pendingViews';

type Feed = InfiniteData<MaterialsResponse, string | undefined>;

/**
 * Revision comes back as `groups` (one per subject, each with `items`) and `items: null`; textbooks as a flat
 * `items`. The screen reads a flat `items` for both, so a revision page without `items` is flattened here.
 */
export function flattenRevision(page: MaterialsResponse, view: MaterialsView): MaterialsResponse {
  if (view !== 'revision' || page.items) {
    return page;
  }
  return { ...page, groups: [], items: (page.groups ?? []).flatMap(g => g.items) };
}

/** #27: one tab of a student's materials. `subjectId` undefined = all subjects. */
export function useMaterials(studentId: string | null | undefined, view: MaterialsView, subjectId?: string) {
  return useInfiniteQuery({
    queryKey: qk.materials.forStudent(studentId ?? '', view, subjectId),
    queryFn: async ({ pageParam, signal }) =>
      flattenRevision(
        await api.call(endpoints.materials.forStudent, {
          path: { studentId: studentId ?? '' },
          query: { view, subjectId, before: pageParam },
          signal,
        }),
        view,
      ),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: last => last.nextBefore ?? undefined,
    enabled: !!studentId,
    // Switching tab or subject keeps the last list (and the tabs) on screen while the next one loads.
    placeholderData: keepPreviousData,
  });
}

/** Every loaded page merged into one response (lessons: groups appended; the rest come from page 1). */
export function mergePages(data: { pages: MaterialsResponse[] } | undefined): MaterialsResponse | undefined {
  const pages = data?.pages;
  if (!pages || pages.length === 0) {
    return undefined;
  }
  const [first] = pages;
  return {
    ...first,
    groups: first.groups ? pages.flatMap(p => p.groups ?? []) : null,
    nextBefore: pages[pages.length - 1].nextBefore,
  };
}

/** The items of a response in screen order (for "Next attachment"). */
export function itemsInOrder(res: MaterialsResponse | undefined): MaterialItem[] {
  if (!res) {
    return [];
  }
  return [...(res.groups ?? []).flatMap(g => g.items), ...(res.items ?? [])];
}

function clearNew(page: MaterialsResponse, materialId: string): MaterialsResponse {
  const patch = (items: MaterialItem[]) => items.map(i => (i.materialId === materialId && i.isNew ? { ...i, isNew: false } : i));
  return {
    ...page,
    groups: page.groups?.map(g => ({ ...g, items: patch(g.items) })) ?? null,
    items: page.items ? patch(page.items) : page.items,
  };
}

/** Clears the "new" dot of one material in every loaded materials feed. */
export function markSeenInCache(qc: QueryClient, materialId: string): void {
  qc.setQueriesData<Feed>({ queryKey: qk.materials.all }, old =>
    old ? { ...old, pages: old.pages.map(p => clearNew(p, materialId)) } : old,
  );
}

async function send(materialId: string): Promise<void> {
  await api.call(endpoints.materials.markViewed, { path: { materialId } });
}

/** Sends the views made offline. Called when the phone comes back online; safe to call any time. */
export async function flushPendingViews(qc?: QueryClient): Promise<number> {
  let sent = 0;
  for (const materialId of pendingViews.list()) {
    try {
      await send(materialId);
      pendingViews.remove(materialId);
      sent += 1;
    } catch {
      // Still offline or a server error: keep it for the next time.
    }
  }
  if (sent > 0 && qc) {
    await qc.invalidateQueries({ queryKey: qk.config.badgesAll() });
    await qc.invalidateQueries({ queryKey: qk.home.all });
  }
  return sent;
}

let flushWired = false;

/** AppRoot: flush the queue whenever TanStack's onlineManager goes online. */
export function wirePendingViewsFlush(qc: QueryClient): void {
  if (flushWired) {
    return;
  }
  flushWired = true;
  onlineManager.subscribe(online => {
    if (online) {
      flushPendingViews(qc).catch(() => undefined);
    }
  });
}

/** #80: record that the caller opened a material. Never throws, never shows an error. */
export function useMarkViewed() {
  const qc = useQueryClient();
  return useCallback(
    (materialId: string) => {
      markSeenInCache(qc, materialId);
      // A refetch already in flight would bring the dot back: cancel it, then patch what it restored.
      qc.cancelQueries({ queryKey: qk.materials.all })
        .then(() => markSeenInCache(qc, materialId))
        .catch(() => undefined);
      if (!onlineManager.isOnline()) {
        pendingViews.add(materialId);
        return;
      }
      send(materialId)
        .then(() =>
          Promise.all([
            qc.invalidateQueries({ queryKey: qk.config.badgesAll() }),
            qc.invalidateQueries({ queryKey: qk.home.all }),
          ]),
        )
        .catch(() => pendingViews.add(materialId));
    },
    [qc],
  );
}


// ---- Teacher side (C35) ----

/** #81: every material of one class (all three sections; the tabs filter on the phone). */
export function useClassMaterials(classId: string | undefined) {
  return useQuery<ClassMaterialsResponse>({
    queryKey: qk.materials.forClass(classId ?? ''),
    queryFn: ({ signal }) => api.call(endpoints.materials.forClass, { path: { classId: classId ?? '' }, signal }),
    enabled: !!classId,
  });
}

/** #85: who has seen one material. `enabled` false keeps a closed sheet from asking. */
export function useMaterialViews(materialId: string | null | undefined) {
  return useQuery<MaterialViewsResponse>({
    queryKey: qk.materials.views(materialId ?? ''),
    queryFn: ({ signal }) => api.call(endpoints.materials.views, { path: { materialId: materialId ?? '' }, signal }),
    enabled: !!materialId,
  });
}

function refreshMaterials(client: QueryClient) {
  return refreshAfterAction(client, qk.materials.all, qk.agenda.all, qk.config.badgesAll(), qk.home.all);
}

export interface PostMaterialVars extends Omit<CreateMaterialRequest, 'fileId'> {
  /** Files and photos: uploaded first (purpose=material), then the post sends the `fileId`. Links omit it. */
  file?: LocalFile;
}

/** #82: upload (if a file), then POST /materials. 422 field errors land on the form (title, url, fileId, date). */
export function useCreateMaterial() {
  const client = useQueryClient();
  return useMutation<CreateMaterialResponse, unknown, PostMaterialVars>({
    mutationFn: async ({ file, ...body }) => {
      const fileId = file ? (await uploadFile(file, 'material')).fileId : undefined;
      return api.call(endpoints.materials.create, { body: { ...body, ...(fileId ? { fileId } : {}) } });
    },
    onSuccess: () => refreshMaterials(client),
  });
}

/** #83: rename, move to Revision, hide or show. */
export function useUpdateMaterial(materialId: string) {
  const client = useQueryClient();
  return useMutation<UpdateMaterialResponse, unknown, UpdateMaterialRequest>({
    mutationFn: body => api.call(endpoints.materials.update, { path: { materialId }, body }),
    onSuccess: () => refreshMaterials(client),
  });
}

/** #84: students and parents lose access. */
export function useRemoveMaterial(materialId: string) {
  const client = useQueryClient();
  return useMutation<void, unknown, void>({
    mutationFn: () => api.call(endpoints.materials.remove, { path: { materialId } }),
    onSuccess: () => refreshMaterials(client),
  });
}
