// After a parent or student action: refetch the module it changed, plus Home and the drawer badges, which count it.
import type { QueryClient, QueryKey } from '@tanstack/react-query';
import { qk } from './queryKeys';

export function refreshAfterAction(client: QueryClient, ...modules: QueryKey[]): Promise<unknown> {
  return Promise.all(
    [...modules, qk.home.all, qk.config.badgesAll()].map(queryKey => client.invalidateQueries({ queryKey })),
  );
}
