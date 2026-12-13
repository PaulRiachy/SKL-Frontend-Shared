// TanStack Query defaults (ARCHITECTURE §5). No polling: data refreshes through invalidation.
import { QueryClient } from '@tanstack/react-query';
import { isAppError } from './errors';

export const MAX_QUERY_RETRIES = 2;

/**
 * Retry only what a retry can fix: offline, timeout and 5xx (not 501 NOT_MOCKED), at most twice.
 * Never 4xx (401 included: the transport already refreshed and retried), never a cancel.
 * `failureCount` is 0 on the first failure (TanStack v5).
 */
export function shouldRetry(failureCount: number, error: unknown): boolean {
  if (failureCount >= MAX_QUERY_RETRIES || !isAppError(error)) {
    return false;
  }
  if (error.kind === 'offline' || error.kind === 'timeout') {
    return true;
  }
  const status = error.status ?? 0;
  return error.kind === 'http' && status >= 500 && status !== 501;
}

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: shouldRetry,
        staleTime: 30_000,
        refetchOnWindowFocus: false,
        // Offline, TanStack would pause a first load: a skeleton with no message and no Try again (C22). Run it:
        // it fails as `offline` (ErrorState, or the cached data stays), and the reconnect refetches.
        networkMode: 'always',
        refetchOnReconnect: true,
      },
      mutations: {
        // Mutations are retried by the user (with the same Idempotency-Key), never automatically.
        retry: 0,
        // Offline: fail at once with a message. Paused, the button would spin and the request go out later (C22).
        networkMode: 'always',
      },
    },
  });
}
