// Mock handler registry (API-LAYER §4). Split out of transport/mock.ts in C07 so handlers, seed and
// the Postman export load in plain Node: nothing here (or in src/mocks/) may import native modules.
import type { AnyEndpoint, NoBody, PathValue, QueryValue, ReqOf, ResOf } from '../def';
import type { MockScenario } from '../../utils/env';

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

const errorResults = new Map<string, () => MockResult>();

export interface MockHandlerOptions {
  /** What this mutation answers in the `errors` scenario: its documented 4xx (default 500). */
  onErrorScenario?: () => MockResult;
}

export function registerMockHandler<E extends AnyEndpoint>(
  entry: E,
  handler: MockHandler<E>,
  opts: MockHandlerOptions = {},
): void {
  handlers.set(entry.id, handler as unknown as MockHandler);
  if (opts.onErrorScenario) {
    errorResults.set(entry.id, opts.onErrorScenario);
  } else {
    errorResults.delete(entry.id);
  }
}

/** The documented error a mutation gives in the `errors` scenario, if it declared one. */
export function getErrorScenarioResult(entry: Pick<AnyEndpoint, 'id'>): MockResult | undefined {
  return errorResults.get(entry.id)?.();
}

export function hasMockHandler(entry: AnyEndpoint): boolean {
  return handlers.has(entry.id);
}

/** Tests only. */
export function clearMockHandlers(): void {
  handlers.clear();
  errorResults.clear();
}

/** A ProblemDetails error result for handlers: `return problem(409, 'ALREADY_SUBMITTED')`. */
export function problem(
  status: number,
  code?: string,
  title?: string,
  errors?: Record<string, string[]>,
): MockResult<never> {
  return {
    status,
    headers: { 'content-type': 'application/problem+json' },
    body: { status, code, title, errors, traceId: `mock-${Date.now().toString(36)}` } as never,
  };
}

/** The registered handler for an entry (the transport and the Postman export). */
export function getMockHandler(entry: Pick<AnyEndpoint, 'id'>): MockHandler | undefined {
  return handlers.get(entry.id);
}
