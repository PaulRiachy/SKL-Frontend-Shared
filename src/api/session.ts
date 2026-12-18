// Session hook point for the transports (ARCHITECTURE §6, ADR-011).
// - The access token lives here, in memory. The refresh token lives in Keychain: C08's auth/session.ts
//   plugs it in with `configureSession`.
// - On a 401: ONE shared `POST /auth/refresh` (rotation: two concurrent refreshes would revoke the
//   whole token family), then the original request is retried once.
// - `epoch` changes on sign-in, logout and expiry. A refresh that finishes in another epoch is dropped,
//   so a logout during a refresh can't bring the session back.
import { abortError, isAppError, sessionExpiredError } from './errors';
import { newIdempotencyKey } from './idempotency';
import type { TokenPair } from './types/auth';
import type { TransportResponse } from './transport/types';

export interface SessionHandlers {
  /** Read the stored refresh token (Keychain). null = never signed in or signed out. */
  getRefreshToken: () => Promise<string | null>;
  /** Persist a rotated pair (refresh token → Keychain). */
  saveTokens: (pair: TokenPair) => Promise<void>;
  /** Delete the stored refresh token. */
  clearTokens: () => Promise<void>;
  /** The session expired (refresh failed or 401 after the retry). Called once per session. */
  onSessionExpired: () => void;
}

const noopHandlers: SessionHandlers = {
  getRefreshToken: async () => null,
  saveTokens: async () => {},
  clearTokens: async () => {},
  onSessionExpired: () => {},
};

/** Calls `POST /auth/refresh` through the normal pipeline. Registered by client.ts (avoids a cycle). */
type Refresher = (refreshToken: string, attemptId: string) => Promise<TokenPair>;

let handlers: SessionHandlers = noopHandlers;
let refresher: Refresher | null = null;
let accessToken: string | null = null;
let epoch = 0;
let refreshing: Promise<string> | null = null;

export function configureSession(h: Partial<SessionHandlers>): void {
  handlers = { ...noopHandlers, ...h };
}

export function registerRefresher(fn: Refresher): void {
  refresher = fn;
}

export function getAccessToken(): string | null {
  return accessToken;
}

/** After sign-in (C08): keep the access token in memory and persist the pair. */
export async function setSession(pair: TokenPair): Promise<void> {
  epoch += 1;
  refreshing = null;
  accessToken = pair.accessToken;
  await handlers.saveTokens(pair);
}

/** Logout (C08): forget the access token, drop any in-flight refresh, delete the stored refresh token. */
export async function endSession(): Promise<void> {
  epoch += 1;
  refreshing = null;
  accessToken = null;
  await handlers.clearTokens();
}

/** Tests only: back to a fresh, unconfigured state. */
export function resetSessionForTests(): void {
  handlers = noopHandlers;
  accessToken = null;
  epoch = 0;
  refreshing = null;
}

/** Expires the session seen at `seenEpoch`, once: a burst of failing requests signs out once. */
async function expireSession(seenEpoch: number): Promise<void> {
  if (seenEpoch !== epoch) {
    return;
  }
  epoch += 1;
  refreshing = null;
  accessToken = null;
  try {
    await handlers.clearTokens();
  } finally {
    handlers.onSessionExpired();
  }
}

/** Expired-session classes: the refresh token itself was refused. Others (offline, 5xx) keep it. */
function isRefreshRejected(e: unknown): boolean {
  return isAppError(e) && e.kind === 'http' && (e.status === 400 || e.status === 401 || e.status === 403);
}

/** 503 REFRESH_RETRY_UNAVAILABLE: the retry window could not answer. Not a rejected token: never sign out. */
function isRetryUnavailable(e: unknown): boolean {
  return isAppError(e) && e.status === 503 && e.code === 'REFRESH_RETRY_UNAVAILABLE';
}

async function doRefresh(startEpoch: number): Promise<string> {
  const refreshToken = await handlers.getRefreshToken();
  if (!refreshToken || !refresher) {
    await expireSession(startEpoch);
    throw sessionExpiredError();
  }
  // One id for this refresh and its single retry: the backend then answers a repeated request
  // with the same new pair for 60 s instead of treating the rotated token as stolen.
  const attemptId = newIdempotencyKey();
  let pair: TokenPair;
  try {
    try {
      pair = await refresher(refreshToken, attemptId);
    } catch (first) {
      if (!isRetryUnavailable(first)) {
        throw first;
      }
      pair = await refresher(refreshToken, attemptId);
    }
  } catch (e) {
    if (isRefreshRejected(e)) {
      await expireSession(startEpoch);
      throw sessionExpiredError(e);
    }
    throw e; // offline / timeout / 5xx: keep the session, the request fails with that error
  }
  if (startEpoch !== epoch) {
    // Logged out (or signed in again) meanwhile: drop the result.
    throw sessionExpiredError();
  }
  accessToken = pair.accessToken;
  await handlers.saveTokens(pair);
  return pair.accessToken;
}

/** Single flight: every caller during a refresh shares one promise. */
export function refreshOnce(): Promise<string> {
  if (!refreshing) {
    const startEpoch = epoch;
    const p: Promise<string> = doRefresh(startEpoch).finally(() => {
      if (refreshing === p) {
        refreshing = null;
      }
    });
    refreshing = p;
  }
  return refreshing;
}

/** Waits for `p`, but rejects with an AbortError as soon as `signal` aborts. `p` itself keeps running. */
export function raceAbort<T>(p: Promise<T>, signal?: AbortSignal): Promise<T> {
  if (!signal) {
    return p;
  }
  if (signal.aborted) {
    return Promise.reject(abortError());
  }
  return new Promise<T>((resolve, reject) => {
    const onAbort = () => reject(abortError());
    signal.addEventListener('abort', onAbort);
    p.then(
      v => {
        signal.removeEventListener('abort', onAbort);
        resolve(v);
      },
      e => {
        signal.removeEventListener('abort', onAbort);
        reject(e);
      },
    );
  });
}

/**
 * Sends an `auth: true` request with the current token. On a 401:
 * 1. join any refresh in flight; if the token changed since we sent, just retry with the new one
 *    (stale-token race: refreshing again would reuse a rotated refresh token);
 * 2. otherwise refresh once (shared), then retry once;
 * 3. a 401 on the retry expires the session and is returned for the caller to throw.
 * Bootstrap: no access token in memory yet (app start) but a stored refresh token → refresh first.
 */
export async function withAuth(
  send: (token: string | null) => Promise<TransportResponse>,
  signal?: AbortSignal,
): Promise<TransportResponse> {
  const seenEpoch = epoch;
  if (refreshing) {
    await raceAbort(refreshing, signal);
  } else if (!accessToken && (await handlers.getRefreshToken())) {
    await raceAbort(refreshOnce(), signal);
  }

  const used = accessToken;
  const first = await send(used);
  if (first.status !== 401) {
    return first;
  }

  if (refreshing) {
    await raceAbort(refreshing, signal).catch(() => undefined);
  }
  let fresh: string;
  if (accessToken && accessToken !== used) {
    fresh = accessToken;
  } else if (seenEpoch !== epoch && !accessToken) {
    // The session ended while this request was in flight (logout or expiry).
    throw sessionExpiredError();
  } else {
    fresh = await raceAbort(refreshOnce(), signal);
  }

  const retryEpoch = epoch;
  const retry = await send(fresh);
  if (retry.status === 401) {
    await expireSession(retryEpoch);
  }
  return retry;
}
