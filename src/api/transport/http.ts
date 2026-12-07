// HTTP transport (API-LAYER §3): fetch against API_BASE_URL. Only sends and reads: auth, the
// single-flight refresh, timeouts and ProblemDetails mapping live in client.ts / session.ts.
import { apiBaseUrl } from '../../utils/env';
import type { Transport, TransportResponse } from './types';

export interface HttpTransportOptions {
  /** Defaults to API_BASE_URL (read per request). */
  baseUrl?: () => string;
  /** Defaults to the global fetch (read per request, so tests can replace it). */
  fetchImpl?: () => typeof fetch;
}

function readHeaders(h: Headers): Record<string, string> {
  const out: Record<string, string> = {};
  h.forEach((value, key) => {
    out[key.toLowerCase()] = value;
  });
  return out;
}

export function createHttpTransport(opts: HttpTransportOptions = {}): Transport {
  const baseUrl = opts.baseUrl ?? apiBaseUrl;
  const getFetch = opts.fetchImpl ?? (() => fetch);
  return async (req): Promise<TransportResponse> => {
    const res = await getFetch()(baseUrl() + req.url, {
      method: req.method,
      headers: req.headers,
      body: req.body,
      signal: req.signal,
    });
    const text = res.status === 204 || res.status === 304 ? '' : await res.text();
    return { status: res.status, headers: readHeaders(res.headers), text };
  };
}

export const httpTransport = createHttpTransport();
