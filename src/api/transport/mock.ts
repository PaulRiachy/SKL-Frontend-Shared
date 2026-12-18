// Mock transport (API-LAYER §4): in-process, no network.
// - handlers are registered per registry entry (src/mocks/handlers/<module>.ts, installed by installMocks())
// - an entry without a handler answers 501 NOT_MOCKED
// - scenarios: `offline` throws the same TypeError as fetch; `slow` uses slowLatencyMs; `errors` answers
//   500 to every GET and the handler's documented error (or 500) to mutations, except the exempt
//   modules (auth, files) so sign-in still works; `empty` is applied by the handlers themselves.
// Handler results go through JSON, exactly like the wire: `undefined` fields disappear (omitted, not null).
import { abortError } from '../errors';
import { envMockScenario } from '../../utils/env';
import type { MockScenario } from '../../utils/env';
import { getErrorScenarioResult, getMockHandler, problem } from './mockRegistry';
import type { MockResult } from './mockRegistry';
import type { Transport, TransportResponse } from './types';

export {
  clearMockHandlers,
  getMockHandler,
  hasMockHandler,
  problem,
  registerMockHandler,
} from './mockRegistry';
export type { MockHandler, MockRequest, MockResult } from './mockRegistry';

// ---- options ------------------------------------------------------------------------------------

export interface MockOptions {
  /** [min, max] simulated latency in ms. C06 default [0, 0]; C07 sets [200, 600]. */
  latencyMs: [number, number];
  /** Latency in the `slow` scenario (Skeletons visible). */
  slowLatencyMs: [number, number];
  /** Modules that ignore the `errors` scenario. */
  errorsExemptModules: readonly string[];
  /** Defaults to MOCK_SCENARIO from the env file. */
  scenario: () => MockScenario;
  /**
   * Leave out object keys whose value is `null`, as the backend does for many fields ("Omitted if null",
   * ADR-047). Off by default (our suites assert the null shapes); `omitNulls.test.ts` and the contract runs switch it on.
   * Array items stay as they are.
   */
  omitNulls: boolean;
}

const defaults: MockOptions = {
  latencyMs: [0, 0],
  slowLatencyMs: [2000, 4000],
  errorsExemptModules: ['auth', 'files'],
  scenario: envMockScenario,
  omitNulls: false,
};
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
  const [min, max] = scenario === 'slow' ? options.slowLatencyMs : options.latencyMs;
  await wait(min + Math.random() * Math.max(0, max - min), req.signal);
  if (scenario === 'offline') {
    // The same error fetch throws when there is no network.
    throw new TypeError('Network request failed');
  }

  const handler = getMockHandler(req.endpoint);
  let result: MockResult;
  if (scenario === 'errors' && !options.errorsExemptModules.includes(req.endpoint.module)) {
    result =
      req.endpoint.method === 'GET'
        ? problem(500, undefined, 'Mock errors scenario')
        : getErrorScenarioResult(req.endpoint) ?? problem(500, undefined, 'Mock errors scenario');
  } else if (!handler) {
    result = problem(501, 'NOT_MOCKED', `No mock handler for ${req.endpoint.id}`);
  } else {
    try {
      result = await handler({
        endpoint: req.endpoint,
        path: req.parts.path,
        query: req.parts.query,
        body: req.parts.body,
        headers: lowerKeys(req.headers),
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
  const asText = req.endpoint.text && typeof result.body === 'string';
  const status = result.status ?? (hasBody ? 200 : 204);
  return {
    status,
    headers: {
      ...(hasBody ? { 'content-type': asText ? 'text/csv; charset=utf-8' : 'application/json' } : {}),
      ...lowerKeys(result.headers ?? {}),
    },
    text: asText ? (result.body as string) : hasBody ? JSON.stringify(result.body, options.omitNulls ? dropNull : undefined) : '',
  };
};

function dropNull(key: string, value: unknown): unknown {
  // The root and array items (key is an index) are kept: only object members vanish.
  return value === null && key !== '' && !/^\d+$/.test(key) ? undefined : value;
}

function lowerKeys(h: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(h)) {
    out[k.toLowerCase()] = v;
  }
  return out;
}
