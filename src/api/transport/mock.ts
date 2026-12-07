// Mock transport (API-LAYER §4): in-process, no network. C06 is dispatch only:
// - handlers are registered per registry entry (C07 writes them in src/mocks/handlers/<module>.ts)
// - an entry without a handler answers 501 NOT_MOCKED
// - the `offline` scenario throws the same TypeError as fetch; the other scenarios arrive in C07
// Handler results go through JSON, exactly like the wire: `undefined` fields disappear (omitted, not null).
import { abortError } from '../errors';
import type { AnyEndpoint, NoBody, PathValue, QueryValue, ReqOf, ResOf } from '../def';
import { envMockScenario } from '../../utils/env';
import type { MockScenario } from '../../utils/env';
import type { Transport, TransportResponse } from './types';

export interface MockRequest<E extends AnyEndpoint = AnyEndpoint> {
  endpoint: E;
  path: Record<string, PathValue>;
  query: Record<string, QueryValue>;
  body: [ReqOf<E>] extends [NoBody] ? undefined : ReqOf<E>;
  headers: Record<string, string>;
  scenario: MockScenario;
}

export interface MockResult<Res = unknown> {
  /** Default: 200 with a body, 204 without one. */
  status?: number;
  body?: Res;
  headers?: Record<string, string>;
}

export type MockHandler<E extends AnyEndpoint = AnyEndpoint> = (
  req: MockRequest<E>,
) => MockResult<ResOf<E>> | Promise<MockResult<ResOf<E>>>;

const handlers = new Map<string, MockHandler>();

export function registerMockHandler<E extends AnyEndpoint>(entry: E, handler: MockHandler<E>): void {
  handlers.set(entry.id, handler as unknown as MockHandler);
}

export function hasMockHandler(entry: AnyEndpoint): boolean {
  return handlers.has(entry.id);
}

/** Tests only. */
export function clearMockHandlers(): void {
  handlers.clear();
}

/** A ProblemDetails error result for handlers: `return problem(409, 'ALREADY_SUBMITTED')`. */
export function problem(status: number, code?: string, title?: string): MockResult<never> {
  return {
    status,
    headers: { 'content-type': 'application/problem+json' },
    body: { status, code, title, traceId: `mock-${Date.now().toString(36)}` } as never,
  };
}

// ---- options ------------------------------------------------------------------------------------

export interface MockOptions {
  /** [min, max] simulated latency in ms. C06 default [0, 0]; C07 sets [200, 600]. */
  latencyMs: [number, number];
  /** Defaults to MOCK_SCENARIO from the env file. */
  scenario: () => MockScenario;
}

const defaults: MockOptions = { latencyMs: [0, 0], scenario: envMockScenario };
let options: MockOptions = { ...defaults };

export function configureMock(partial: Partial<MockOptions>): void {
  options = { ...options, ...partial };
}

export function resetMockOptions(): void {
  options = { ...defaults };
}

function wait(ms: number, signal: AbortSignal): Promise<void> {
  if (signal.aborted) {
    return Promise.reject(abortError());
  }
  if (ms <= 0) {
    return Promise.resolve();
  }
  return new Promise((resolve, reject) => {
    const onAbort = () => {
      clearTimeout(timer);
      reject(abortError());
    };
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    signal.addEventListener('abort', onAbort);
  });
}

// ---- the transport ------------------------------------------------------------------------------

export const mockTransport: Transport = async (req): Promise<TransportResponse> => {
  const scenario = options.scenario();
  const [min, max] = options.latencyMs;
  await wait(min + Math.random() * Math.max(0, max - min), req.signal);
  if (scenario === 'offline') {
    // The same error fetch throws when there is no network.
    throw new TypeError('Network request failed');
  }

  const handler = handlers.get(req.endpoint.id);
  let result: MockResult;
  if (!handler) {
    result = problem(501, 'NOT_MOCKED', `No mock handler for ${req.endpoint.id}`);
  } else {
    try {
      result = await handler({
        endpoint: req.endpoint,
        path: req.parts.path,
        query: req.parts.query,
        body: req.parts.body,
        headers: req.headers,
        scenario,
      });
    } catch (e) {
      // A bug in a handler is a 500, not a network failure.
      console.error(`mock handler ${req.endpoint.id} threw`, e);
      result = problem(500, 'MOCK_HANDLER_ERROR', String(e));
    }
  }
  if (req.signal.aborted) {
    throw abortError();
  }

  const hasBody = result.body !== undefined;
  const status = result.status ?? (hasBody ? 200 : 204);
  return {
    status,
    headers: {
      ...(hasBody ? { 'content-type': 'application/json' } : {}),
      ...lowerKeys(result.headers ?? {}),
    },
    text: hasBody ? JSON.stringify(result.body) : '',
  };
};

function lowerKeys(h: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(h)) {
    out[k.toLowerCase()] = v;
  }
  return out;
}
