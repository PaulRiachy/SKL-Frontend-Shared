// Typed endpoint definitions (API-LAYER §1, ADR-011).
// `def<Req, Res, Q>()({ method, path, live })` carries the request/response types as phantom types.
// The path is the spec string verbatim, query hint included ('/students/{studentId}/grades?termId=').
// `{param}` placeholders become a required `path` object; the query hint becomes the optional `query` keys.
import type { HttpMethod } from './types/common';

/** Phantom keys: never present at runtime, hidden from autocomplete. */
declare const TYPES: unique symbol;
/* eslint-disable @typescript-eslint/no-unused-vars -- type-only brands, never values */
declare const NO_BODY: unique symbol;
declare const AUTO: unique symbol;
declare const NO_QUERY: unique symbol;
/* eslint-enable @typescript-eslint/no-unused-vars */

/** `Req` for a POST/PUT/PATCH that sends no body (e.g. notifications.markAllRead). */
export type NoBody = typeof NO_BODY;
/** `Q` for an endpoint without query parameters. */
export type NoQuery = typeof NO_QUERY;
/** Default type argument: resolved from the method (Req) or the path's query hint (Q). */
type Auto = typeof AUTO;

/**
 * Placeholder request body for a module whose types are not written yet (`// TODO types: C<nn>`).
 * An object type, so a POST/PUT/PATCH can't forget its body.
 */
export type Todo = Record<string, unknown>;

export type QueryValue = string | number | boolean | null | undefined;
export type PathValue = string | number;

// ---- template-literal helpers ------------------------------------------------------------------

export type StripQuery<P extends string> = P extends `${infer Base}?${string}` ? Base : P;
type QueryHint<P extends string> = P extends `${string}?${infer Q}` ? Q : '';
type HintKeys<S extends string> = S extends `${infer K}=${infer Rest}`
  ? K | (Rest extends `${string}&${infer R}` ? HintKeys<R> : never)
  : never;
type ParamNames<P extends string> = P extends `${string}{${infer K}}${infer Rest}`
  ? K | ParamNames<Rest>
  : never;

/** `'/students/{studentId}/grades/{subjectId}?termId='` → `'studentId' | 'subjectId'`. */
export type PathParams<P extends string> = ParamNames<StripQuery<P>>;
/** `'/cms/config?role=&locale='` → `'role' | 'locale'`. */
export type QueryKeys<P extends string> = HintKeys<QueryHint<P>>;

type DefaultQuery<P extends string> = [QueryKeys<P>] extends [never]
  ? NoQuery
  : { [K in QueryKeys<P>]?: QueryValue };
type BodylessMethod = 'GET' | 'DELETE';
type DefaultReq<M extends HttpMethod> = M extends BodylessMethod ? NoBody : Todo;

// ---- the entry ---------------------------------------------------------------------------------

export interface EndpointFlags {
  /** The backend has implemented it: `hybrid` mode sends it over HTTP. */
  live: boolean;
  /** Adds `Authorization: Bearer`. Default true. */
  auth?: boolean;
  /** Adds `Idempotency-Key`, reused on the 401 retry. */
  idempotent?: boolean;
  /** Body is FormData (POST /files). */
  multipart?: boolean;
  /** The response is plain text (a CSV file): `api.call` returns the string, not parsed JSON (C43). */
  text?: boolean;
  /** Sends If-None-Match and handles 304 (GET /cms/config). */
  etag?: boolean;
  /**
   * `false` = the backend has no such endpoint (ADR-049). Mock mode still answers; live and hybrid
   * builds never send the request: `api.call` rejects with `NOT_AVAILABLE`. Default true.
   */
  available?: boolean;
}

export interface Endpoint<
  M extends HttpMethod = HttpMethod,
  P extends string = string,
  Req = unknown,
  Res = unknown,
  Q = unknown,
> {
  /** `'<module>.<name>'`, stamped by `defineRegistry`. */
  readonly id: string;
  readonly module: string;
  readonly name: string;
  readonly method: M;
  /** Spec path, query hint included. */
  readonly path: P;
  readonly live: boolean;
  readonly auth: boolean;
  readonly idempotent: boolean;
  readonly multipart: boolean;
  readonly text: boolean;
  readonly etag: boolean;
  readonly available: boolean;
  readonly [TYPES]?: { req: Req; res: Res; query: Q };
}

/** Any registry entry. Covariant phantom types make every typed entry assignable to it. */
export type AnyEndpoint = Endpoint<HttpMethod, string, unknown, unknown, unknown>;

type Phantom<E extends AnyEndpoint> = NonNullable<E[typeof TYPES]>;
export type ReqOf<E extends AnyEndpoint> = Phantom<E>['req'];
export type ResOf<E extends AnyEndpoint> = Phantom<E>['res'];
export type QueryOf<E extends AnyEndpoint> = Phantom<E>['query'];

/**
 * Curried so explicit `<Req, Res, Q>` don't block inference of the literal method and path:
 * `def<LoginRequest, LoginResponse>()({ method: 'POST', path: '/auth/login', live: false, auth: false })`.
 */
export function def<Req = Auto, Res = unknown, Q = Auto>() {
  return <const M extends HttpMethod, const P extends string>(
    cfg: EndpointFlags & { method: M; path: P },
  ): Endpoint<
    M,
    P,
    [Req] extends [Auto] ? DefaultReq<M> : Req,
    Res,
    [Q] extends [Auto] ? DefaultQuery<P> : Q
  > => ({
    id: '',
    module: '',
    name: '',
    method: cfg.method,
    path: cfg.path,
    live: cfg.live,
    auth: cfg.auth ?? true,
    idempotent: cfg.idempotent ?? false,
    multipart: cfg.multipart ?? false,
    text: cfg.text ?? false,
    etag: cfg.etag ?? false,
    available: cfg.available ?? true,
  });
}

type Registry = Record<string, Record<string, AnyEndpoint>>;

/** Stamps `id`, `module` and `name` on every entry (used by mock dispatch, query keys, Postman). */
export function defineRegistry<R extends Registry>(registry: R): R {
  const out: Record<string, Record<string, AnyEndpoint>> = {};
  for (const [module, entries] of Object.entries(registry)) {
    out[module] = {};
    for (const [name, entry] of Object.entries(entries)) {
      out[module][name] = Object.freeze({ ...entry, id: `${module}.${name}`, module, name });
    }
    Object.freeze(out[module]);
  }
  return Object.freeze(out) as R;
}

// ---- call arguments ----------------------------------------------------------------------------

type PathArg<P extends string> = [PathParams<P>] extends [never]
  ? {}
  : { path: { [K in PathParams<P>]: PathValue } };
type QueryArg<Q> = [Q] extends [NoQuery] ? {} : { query?: Q };
type BodyArg<M extends HttpMethod, Req> = M extends BodylessMethod
  ? {}
  : [Req] extends [NoBody]
  ? {}
  : { body: Req };
type WriteArg<M extends HttpMethod> = M extends 'GET'
  ? {}
  : {
      /** For idempotent entries: reuse the same key across re-taps (see `useIdempotencyKey`). */
      idempotencyKey?: string;
    };

export interface CommonCallArgs {
  signal?: AbortSignal;
  /** Overrides the default request timeout (ms). */
  timeoutMs?: number;
}

export type CallArgs<E extends AnyEndpoint> = PathArg<E['path']> &
  QueryArg<QueryOf<E>> &
  BodyArg<E['method'], ReqOf<E>> &
  WriteArg<E['method']> &
  CommonCallArgs;

/** `api.call(entry)` may omit the args object only when nothing in it is required. */
export type CallRest<E extends AnyEndpoint> = {} extends CallArgs<E>
  ? [args?: CallArgs<E>]
  : [args: CallArgs<E>];
