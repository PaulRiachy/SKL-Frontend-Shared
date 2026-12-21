// §6h hooks: help content (Accept-Language comes from the API client; the key carries the locale so a
// language change refetches).
import { useMutation, useQuery } from '@tanstack/react-query';
import { api } from '../../api/client';
import { isEndpointAvailable } from '../../api/availability';
import { endpoints } from '../../api/endpoints';
import { qk } from '../../api/queryKeys';
import type { Locale } from '../../api/types/common';
import type { Role } from '../../theme/roleThemes';
import { useCmsHelp } from '../config/api';
import type { SupportRequestBody, SupportRequestResponse } from '../../api/types/help';

export function useHelp(locale: Locale) {
  return useQuery({
    queryKey: qk.help.get(locale),
    queryFn: ({ signal }) => api.call(endpoints.help.get, { signal }),
    staleTime: 24 * 60 * 60_000,
    enabled: isEndpointAvailable(endpoints.help.get),
  });
}

/** The Help screen's content: GET /help where it exists, else the contacts and FAQs of the CMS config (ADR-070). */
export function useHelpContent(role: Role, locale: Locale) {
  const available = isEndpointAvailable(endpoints.help.get);
  const help = useHelp(locale);
  const cms = useCmsHelp(role, locale, { enabled: !available });
  return available ? help : cms;
}

// #112 (C37): a teacher's support request. 422 field errors, 429 RATE_LIMITED.
export function useContactSupport() {
  return useMutation<SupportRequestResponse, unknown, SupportRequestBody>({
    mutationFn: body => api.call(endpoints.help.contactSupport, { body }),
  });
}
