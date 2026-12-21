// §6b hooks: CMS config, badges, profile, preferences, children (API-LAYER §2, §5 step 5).
// Screens use these; they never import `api`.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/client';
import { isEndpointAvailable } from '../../api/availability';
import { endpoints } from '../../api/endpoints';
import { qk } from '../../api/queryKeys';
import type { Locale } from '../../api/types/common';
import type {
  CmsConfigWire,
  NotifyKey,
  Preferences,
  Profile,
  UpdatePreferencesRequest,
  UpdateProfileRequest,
} from '../../api/types/config';
import type { Role } from '../../theme/roleThemes';
import { helpFromConfig } from './cmsTexts';
import { normalizeCmsConfig } from './normalize';

/**
 * Labels, drawer, quick access, terms. ETag-backed: a 304 returns the cached body. Reloaded per locale.
 * The body saved by the last run (MMKV ETag store) is shown at once and treated as stale, so a cold
 * start, offline too, shows the real drawer while it revalidates.
 */
function cmsQuery(role: Role, locale: Locale) {
  return {
    queryKey: qk.config.cms(role, locale),
    queryFn: ({ signal }: { signal: AbortSignal }) => api.call(endpoints.config.cms, { query: { role, locale }, signal }),
    initialData: () => api.cached(endpoints.config.cms, { query: { role, locale } }),
    initialDataUpdatedAt: 0,
    // Edits in the CMS should show soon; an unchanged config is a small 304 (ADR-070).
    staleTime: 5 * 60_000,
  };
}

export function useCmsConfig(role: Role, locale: Locale, opts: { enabled?: boolean } = {}) {
  return useQuery({
    ...cmsQuery(role, locale),
    enabled: opts.enabled ?? true,
    select: (wire: CmsConfigWire) => normalizeCmsConfig(wire, role, locale),
  });
}

/** Help & support content out of the same config: contacts and FAQs from the CMS. */
export function useCmsHelp(role: Role, locale: Locale, opts: { enabled?: boolean } = {}) {
  return useQuery({
    ...cmsQuery(role, locale),
    enabled: opts.enabled ?? true,
    select: (wire: CmsConfigWire) => helpFromConfig(wire.school, wire.help, locale),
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
    enabled: (opts.enabled ?? true) && isEndpointAvailable(endpoints.config.badges),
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
    networkMode: 'always', // offline fails at once (a message), instead of waiting for the network
    mutationFn: (body: UpdateProfileRequest) => api.call(endpoints.config.updateProfile, { body }),
    onSuccess: res => {
      qc.setQueryData<Profile>(qk.config.profile(), old => (old ? { ...old, phone: res.phone } : old));
      // #33 shows the phone too.
      qc.invalidateQueries({ queryKey: qk.profiles.all });
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: qk.config.profile() }); // not awaited: see useUpdatePreferences
    },
  });
}

export function usePreferences() {
  return useQuery({
    queryKey: qk.config.preferences(),
    queryFn: ({ signal }) => api.call(endpoints.config.preferences, { signal }),
  });
}

/**
 * Merge patch (#13). The switch flips at once (optimistic) and rolls back on an error.
 * Two switches can be in flight together, so a response or a rollback touches only the keys it patched
 * (the full answer of the first would undo the second), and the refetch waits for the last one.
 * The refetch isn't awaited: offline it retries for seconds, and the switch would stay busy on the wrong value.
 */
export function useUpdatePreferences() {
  const qc = useQueryClient();
  const key = qk.config.preferences();
  const mutationKey = ['config', 'updatePreferences'];
  const merge = (notify: Preferences['notify']) =>
    qc.setQueryData<Preferences>(key, old => (old ? { notify: { ...old.notify, ...notify } } : old));
  return useMutation({
    mutationKey,
    networkMode: 'always', // offline: the switch flips back at once
    mutationFn: (patch: UpdatePreferencesRequest) => api.call(endpoints.config.updatePreferences, { body: patch }),
    onMutate: async patch => {
      await qc.cancelQueries({ queryKey: key });
      const previous = qc.getQueryData<Preferences>(key);
      if (previous) {
        qc.setQueryData<Preferences>(key, { notify: { ...previous.notify, ...patch.notify } });
      }
      return { previous };
    },
    onError: (_e, patch, ctx) => {
      const before = ctx?.previous?.notify;
      if (before) {
        qc.setQueryData<Preferences>(key, old => {
          if (!old) {
            return old;
          }
          const notify = { ...old.notify };
          for (const k of Object.keys(patch.notify) as NotifyKey[]) {
            if (before[k] === undefined) {
              delete notify[k];
            } else {
              notify[k] = before[k];
            }
          }
          return { notify };
        });
      }
    },
    onSuccess: (res, patch) =>
      merge(
        Object.fromEntries(
          (Object.keys(patch.notify) as NotifyKey[]).map(k => [k, res.notify[k] ?? patch.notify[k]]),
        ) as Preferences['notify'],
      ),
    onSettled: () => {
      // 1 = this mutation, still counted while it settles.
      if (qc.isMutating({ mutationKey }) <= 1) {
        qc.invalidateQueries({ queryKey: key });
      }
    },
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

/** School name, logo and languages before sign-in (no token). Reloaded rarely: it hardly ever changes. */
export function usePublicConfig(opts: { enabled?: boolean } = {}) {
  return useQuery({
    enabled: opts.enabled ?? true,
    queryKey: qk.config.cmsPublic(),
    queryFn: ({ signal }) => api.call(endpoints.config.cmsPublic, { signal }),
    staleTime: 24 * 60 * 60_000,
  });
}

/**
 * The bell schedule of a grade level, or the default day frame. The backend sends the day's start and end
 * and the breaks only: lesson times come with the timetable.
 */
export function useBellSchedule(role: Role, locale: Locale, gradeLevel?: string | null) {
  const academic = useCmsConfig(role, locale).data?.academicConfig;
  const match = gradeLevel ? academic?.bellSchedules?.find(b => b.gradeLevels.includes(gradeLevel)) : undefined;
  if (match) {
    return match;
  }
  return academic?.defaultDayStart && academic.defaultDayEnd
    ? { gradeLevels: [], dayStart: academic.defaultDayStart, dayEnd: academic.defaultDayEnd, breaks: [] }
    : undefined;
}
