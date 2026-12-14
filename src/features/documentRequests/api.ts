// §6q document requests hooks, parents (spec-parent-services.md #101 #102, spec-screens #46 #47). The screens are in the
// Parent app (features/parent-services).
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/client';
import { endpoints } from '../../api/endpoints';
import { isOutcomeUnknown } from '../../api/errors';
import { qk } from '../../api/queryKeys';
import type { Locale } from '../../api/types/common';
import type { CreateDocumentRequest, CreateDocumentResponse } from '../../api/types/documentRequests';

/** #46: all the parent's children in one list. Pickup hours and the note come translated by the server. */
export function useDocumentRequests(locale: Locale) {
  return useQuery({
    queryKey: qk.documentRequests.list(locale),
    queryFn: ({ signal }) => api.call(endpoints.documentRequests.list, { signal }),
  });
}

export interface CreateDocumentCallbacks {
  /** Mutation-level callbacks: they run even if the sheet was closed (unmounted) while sending. */
  onSuccess?: (res: CreateDocumentResponse) => void;
  onError?: (e: unknown) => void;
}

/** #102. No Idempotency-Key in the spec: after an unknown outcome the list is refetched, so the parent can check it. */
export function useCreateDocumentRequest(callbacks: CreateDocumentCallbacks = {}) {
  const client = useQueryClient();
  const refresh = () => client.invalidateQueries({ queryKey: qk.documentRequests.all });
  return useMutation<CreateDocumentResponse, unknown, CreateDocumentRequest>({
    mutationFn: body => api.call(endpoints.documentRequests.create, { body }),
    onSuccess: res => {
      callbacks.onSuccess?.(res);
      return refresh();
    },
    onError: e => {
      callbacks.onError?.(e);
      return isOutcomeUnknown(e) ? refresh() : undefined;
    },
  });
}
