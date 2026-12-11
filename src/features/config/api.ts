// §6b hooks: CMS config, badges, profile, preferences, children (API-LAYER §2, §5 step 5).
// Screens use these; they never import `api`.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/client';
import { endpoints } from '../../api/endpoints';
import { qk } from '../../api/queryKeys';
import type { Locale } from '../../api/types/common';
import type {
  Preferences,
  Profile,
  UpdatePreferencesRequest,
  UpdateProfileRequest,
} from '../../api/types/config';
import type { Role } from '../../theme/roleThemes';

/**
 * Labels, drawer, quick access, terms. ETag-backed: a 304 returns the cached body. Reloaded per locale.
 * The body saved by the last run (MMKV ETag store) is shown at once and treated as stale, so a cold
 * start, offline too, shows the real drawer while it revalidates.
 */
export function useCmsConfig(role: Role, locale: Locale) {
  return useQuery({
    queryKey: qk.config.cms(role, locale),
    queryFn: ({ signal }) => api.call(endpoints.config.cms, { query: { role, locale }, signal }),
    initialData: () => api.cached(endpoints.config.cms, { query: { role, locale } }),
    initialDataUpdatedAt: 0,
    staleTime: 60 * 60_000,
  });
}

/**
 * Drawer and tile counters. Students and teachers: no studentId. Parents: one per child (pass the
 * active child; disabled until there is one). Invalidated by push / BadgesChanged, never polled.
 */
export function useBadges(studentId?: string | null, opts: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: qk.config.badges(studentId ?? undefined),
    queryFn: ({ signal }) => api.call(endpoints.config.badges, { query: { studentId: studentId ?? undefined }, signal }),
    enabled: opts.enabled ?? true,
  });
}

export function useProfile() {
  return useQuery({
    queryKey: qk.config.profile(),
    queryFn: ({ signal }) => api.call(endpoints.config.profile, { signal }),
  });
}

/** Phone only (#11). Name and email answer 403 FIELD_MANAGED_BY_SCHOOL. */
export function useUpdateProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: UpdateProfileRequest) => api.call(endpoints.config.updateProfile, { body }),
    onSuccess: res => {
      qc.setQueryData<Profile>(qk.config.profile(), old => (old ? { ...old, phone: res.phone } : old));
    },
    onSettled: () => qc.invalidateQueries({ queryKey: qk.config.profile() }),
  });
}

export function usePreferences() {
  return useQuery({
    queryKey: qk.config.preferences(),
    queryFn: ({ signal }) => api.call(endpoints.config.preferences, { signal }),
  });
}

/** Merge patch (#13). The switch flips at once (optimistic) and rolls back on an error. */
export function useUpdatePreferences() {
  const qc = useQueryClient();
  const key = qk.config.preferences();
  return useMutation({
    mutationFn: (patch: UpdatePreferencesRequest) => api.call(endpoints.config.updatePreferences, { body: patch }),
    onMutate: async patch => {
      await qc.cancelQueries({ queryKey: key });
      const previous = qc.getQueryData<Preferences>(key);
      if (previous) {
        qc.setQueryData<Preferences>(key, { notify: { ...previous.notify, ...patch.notify } });
      }
      return { previous };
    },
    onError: (_e, _patch, ctx) => {
      if (ctx?.previous) {
        qc.setQueryData(key, ctx.previous);
      }
    },
    onSuccess: res => qc.setQueryData(key, res),
    onSettled: () => qc.invalidateQueries({ queryKey: key }),
  });
}

/** Parents only (#14): the child switcher. */
export function useChildren(opts: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: qk.config.children(),
    queryFn: ({ signal }) => api.call(endpoints.config.children, { signal }),
    enabled: opts.enabled ?? true,
  });
}
