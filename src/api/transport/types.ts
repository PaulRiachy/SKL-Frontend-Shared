// The request/response contract shared by the http and mock transports (API-LAYER §3, ADR-011).
// `api.call` builds one TransportRequest; auth, refresh, timeouts and error mapping sit above the
// transport, so mock 401s and HTTP 401s take the same path.
import type { AnyEndpoint, PathValue, QueryValue } from '../def';
import type { HttpMethod } from '../types/common';

export interface TransportRequest {
  endpoint: AnyEndpoint;
  method: HttpMethod;
  /** Path + query, relative to the base URL: '/students/abc/homework?termId=t1'. */
  url: string;
  headers: Record<string, string>;
  /** Serialised body: a JSON string or FormData. */
  body?: string | FormData;
  /** Aborted on the caller's abort or the request timeout. */
  signal: AbortSignal;
  /** The unserialised parts, for mock handlers. */
  parts: {
    path: Record<string, PathValue>;
    query: Record<string, QueryValue>;
    body: unknown;
  };
}

export interface TransportResponse {
  status: number;
  /** Lower-cased header names. */
  headers: Record<string, string>;
  /** Raw body ('' when empty). */
  text: string;
}

/** Throws only for network-level failures (fetch TypeError) or an abort. */
export type Transport = (req: TransportRequest) => Promise<TransportResponse>;
