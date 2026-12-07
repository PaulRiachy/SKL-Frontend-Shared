// §6h hooks: help content (Accept-Language comes from the API client; the key carries the locale so a
// language change refetches).
import { useQuery } from '@tanstack/react-query';
import { api } from '../../api/client';
import { endpoints } from '../../api/endpoints';
import { qk } from '../../api/queryKeys';
import type { Locale } from '../../api/types/common';

export function useHelp(locale: Locale) {
  return useQuery({
    queryKey: qk.help.get(locale),
    queryFn: ({ signal }) => api.call(endpoints.help.get, { signal }),
    staleTime: 24 * 60 * 60_000,
  });
}
