// api.call: the only way hooks reach the backend (API-LAYER §2–3, ADR-011).
// Pipeline: build request → withAuth (token, single-flight refresh, one retry) → transport
// (mock | http, chosen per call from API_MODE) → parse → AppError.
// Screens never import this: they use hooks in features/<x>/api.ts.
import type { AnyEndpoint, CallRest, PathValue, QueryValue, ResOf } from './def';
import { endpoints } from './endpoints';
import { abortError, AppError, fromResponse, isAbortError, isAppError } from './errors';
import { createMemoryEtagStore } from './etagStore';
import type { EtagEntry, EtagStore } from './etagStore';
import { isEndpointAvailable, NOT_AVAILABLE } from './availability';
import { newIdempotencyKey } from './idempotency';
import { buildUrl } from './path';
import { registerRefresher, withAuth } from './session';
import { httpTransport } from './transport/http';
import { mockTransport } from './transport/mock';
import type { Transport, TransportRequest, TransportResponse } from './transport/types';
import type { TokenPair } from './types/auth';
import { apiMode } from '../utils/env';
import { currentLanguage } from '../i18n';

export interface ApiConfig {
  /** Default request timeout (ms). */
  timeoutMs: number;
  /** Timeout for the shared refresh request (never cancelled by a caller). */
  refreshTimeoutMs: number;
  etagStore: EtagStore;
  /** Sent as Accept-Language on every request (help, push text…). Default: the app language. */
  acceptLanguage: () => string | undefined;
  /** Tests: override the transports. */
  transports: { http: Transport; mock: Transport };
}

const defaultConfig = (): ApiConfig => ({
  timeoutMs: 20_000,
  refreshTimeoutMs: 15_000,
  etagStore: createMemoryEtagStore(),
  acceptLanguage: currentLanguage,
  transports: { http: httpTransport, mock: mockTransport },
});

let config: ApiConfig = defaultConfig();

export function configureApi(partial: Partial<ApiConfig>): void {
  config = { ...config, ...partial };
}

/** Tests only. */
export function resetApiConfig(): void {
  config = defaultConfig();
}

/** mock → mock · live → http · hybrid → http for `live: true` entries, mock for the rest. */
export function transportKind(entry: AnyEndpoint): 'mock' | 'http' {
  const mode = apiMode();
  if (mode === 'live' || (mode === 'hybrid' && entry.live)) {
    return 'http';
  }
  return 'mock';
}

interface RuntimeArgs {
  path?: Record<string, PathValue>;
  query?: Record<string, QueryValue>;
  body?: unknown;
  signal?: AbortSignal;
  timeoutMs?: number;
  idempotencyKey?: string;
  /** Extra headers (Refresh-Attempt-Id). Internal: not part of the typed call arguments. */
  headers?: Record<string, string>;
}

/**
 * One attempt with a timeout. Maps failures: our timeout → AppError timeout, the caller's abort →
 * AbortError (re-thrown, TanStack treats it as a cancel), fetch TypeError → AppError offline.
 */
async function attempt(
  transport: Transport,
  req: Omit<TransportRequest, 'signal'>,
  callerSignal: AbortSignal | undefined,
  timeoutMs: number,
): Promise<TransportResponse> {
  if (callerSignal?.aborted) {
    throw abortError();
  }
  const ctrl = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    ctrl.abort();
  }, timeoutMs);
  const onAbort = () => ctrl.abort();
  callerSignal?.addEventListener('abort', onAbort);
  try {
    return await transport({ ...req, signal: ctrl.signal });
  } catch (e) {
    if (timedOut) {
      throw new AppError({ kind: 'timeout', cause: e });
    }
    if (callerSignal?.aborted || isAbortError(e)) {
      throw isAbortError(e) ? e : abortError();
    }
    if (isAppError(e)) {
      throw e;
    }
    throw new AppError({ kind: e instanceof TypeError ? 'offline' : 'unknown', cause: e });
  } finally {
    clearTimeout(timer);
    callerSignal?.removeEventListener('abort', onAbort);
  }
}

function parse(entry: AnyEndpoint, url: string, res: TransportResponse, cached?: EtagEntry): unknown {
  if (res.status === 304 && cached) {
    return cached.body;
  }
  if (res.status < 200 || res.status >= 300) {
    throw fromResponse(res.status, res.text, res.headers);
  }
  if (entry.text) {
    return res.text;
  }
  let data: unknown;
  if (res.text) {
    try {
      data = JSON.parse(res.text);
    } catch (e) {
      throw new AppError({ kind: 'unknown', status: res.status, code: 'INVALID_RESPONSE', cause: e });
    }
  }
  const etag = res.headers.etag;
  if (entry.etag && etag) {
    config.etagStore.set(url, { etag, body: data });
  }
  return data;
}

async function execute(entry: AnyEndpoint, args: RuntimeArgs): Promise<unknown> {
  if (!isEndpointAvailable(entry)) {
    throw new AppError({ kind: 'unknown', code: NOT_AVAILABLE });
  }
  const url = buildUrl(entry.path, args.path, args.query);
  const transport = config.transports[transportKind(entry)];
  const cached = entry.etag ? config.etagStore.get(url) : undefined;
  const idempotencyKey = entry.idempotent ? args.idempotencyKey ?? newIdempotencyKey() : undefined;

  let body: string | FormData | undefined;
  if (args.body !== undefined) {
    body = entry.multipart ? (args.body as FormData) : JSON.stringify(args.body);
  }

  const send = (token: string | null) => {
    const headers: Record<string, string> = { Accept: entry.text ? 'text/csv' : 'application/json', ...args.headers };
    const language = config.acceptLanguage();
    if (language) {
      headers['Accept-Language'] = language;
    }
    if (body !== undefined && !entry.multipart) {
      headers['Content-Type'] = 'application/json';
    }
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
    if (idempotencyKey) {
      headers['Idempotency-Key'] = idempotencyKey;
    }
    if (cached) {
      headers['If-None-Match'] = cached.etag;
    }
    return attempt(
      transport,
      {
        endpoint: entry,
        method: entry.method,
        url,
        headers,
        body,
        parts: { path: args.path ?? {}, query: args.query ?? {}, body: args.body },
      },
      args.signal,
      args.timeoutMs ?? config.timeoutMs,
    );
  };

  const res = entry.auth ? await withAuth(send, args.signal) : await send(null);
  return parse(entry, url, res, cached);
}

/**
 * The body cached for an `etag: true` entry (e.g. the CMS config saved before a restart), or undefined.
 * Lets a hook show the last known data at once (`initialData`) while it revalidates.
 */
function cachedBody<E extends AnyEndpoint>(entry: E, ...rest: CallRest<E>): ResOf<E> | undefined {
  if (!entry.etag) {
    return undefined;
  }
  const args = (rest[0] ?? {}) as RuntimeArgs;
  return config.etagStore.get(buildUrl(entry.path, args.path, args.query))?.body as ResOf<E> | undefined;
}

/** The ETag store in use (logout clears it). */
export function etagStore(): EtagStore {
  return config.etagStore;
}

export const api = {
  /**
   * `api.call(endpoints.homework.forStudent, { path: { studentId }, query: { termId } })`.
   * Path params, body and query are typed from the registry entry.
   */
  call<E extends AnyEndpoint>(entry: E, ...rest: CallRest<E>): Promise<ResOf<E>> {
    return execute(entry, (rest[0] ?? {}) as RuntimeArgs) as Promise<ResOf<E>>;
  },
  cached: cachedBody,
};

// The shared refresh goes through the same pipeline (auth: false, so it never recurses) with its
// own timeout and no caller signal: one caller cancelling must never cancel everyone's refresh.
registerRefresher(
  (refreshToken, attemptId) =>
    execute(endpoints.auth.refresh, {
      body: { refreshToken },
      timeoutMs: config.refreshTimeoutMs,
      headers: { 'Refresh-Attempt-Id': attemptId },
    }) as Promise<TokenPair>,
);
