// Test helpers for the API layer (not a test file: Jest only collects __tests__/ and *.test.*).
import Config from 'react-native-config';
import type { Transport, TransportRequest, TransportResponse } from '../transport/types';

export type Responder = (req: TransportRequest) => TransportResponse | Promise<TransportResponse>;

export function fakeTransport(responder: Responder): { transport: Transport; calls: TransportRequest[] } {
  const calls: TransportRequest[] = [];
  const transport: Transport = async req => {
    calls.push(req);
    return responder(req);
  };
  return { transport, calls };
}

export function json(status: number, body?: unknown, headers: Record<string, string> = {}): TransportResponse {
  return {
    status,
    headers: { ...(body === undefined ? {} : { 'content-type': 'application/json' }), ...headers },
    text: body === undefined ? '' : JSON.stringify(body),
  };
}

export interface Deferred<T> {
  promise: Promise<T>;
  resolve: (v: T) => void;
  reject: (e: unknown) => void;
}

export function deferred<T = void>(): Deferred<T> {
  let resolve!: (v: T) => void;
  let reject!: (e: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

/** Lets pending promise callbacks run. */
export async function flush(times = 10): Promise<void> {
  for (let i = 0; i < times; i++) {
    await Promise.resolve();
  }
}

/** jest.setup mocks react-native-config with a plain object: switch values per test. */
export function setEnv(values: Record<string, string | undefined>): void {
  Object.assign(Config as Record<string, string | undefined>, values);
}

export function bearer(req: TransportRequest): string | null {
  const h = req.headers.Authorization;
  return h ? h.replace(/^Bearer /, '') : null;
}
