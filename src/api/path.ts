// Runtime path/query building for registry paths (API-LAYER §1).
// The registry stores the spec path verbatim, query hint included: '/calendar?from=&to=&studentId='.
import type { PathValue, QueryValue } from './def';

export interface SplitPath {
  /** The path without the query hint: '/calendar'. */
  basePath: string;
  /** Query parameter names from the hint: ['from', 'to', 'studentId']. */
  queryKeys: string[];
  /** Fixed values in the hint ('?format=csv' → { format: 'csv' }). Empty values are omitted. */
  fixedQuery: Record<string, string>;
}

export function splitPath(path: string): SplitPath {
  const q = path.indexOf('?');
  if (q < 0) {
    return { basePath: path, queryKeys: [], fixedQuery: {} };
  }
  const queryKeys: string[] = [];
  const fixedQuery: Record<string, string> = {};
  for (const part of path.slice(q + 1).split('&')) {
    if (!part) {
      continue;
    }
    const [key, value = ''] = part.split('=');
    queryKeys.push(key);
    if (value) {
      fixedQuery[key] = value;
    }
  }
  return { basePath: path.slice(0, q), queryKeys, fixedQuery };
}

/** Names of the `{param}` placeholders, in order. */
export function pathParamNames(path: string): string[] {
  const { basePath } = splitPath(path);
  return Array.from(basePath.matchAll(/\{([^}]+)\}/g), m => m[1]);
}

/**
 * Fills `{param}` placeholders with URI-encoded values. Throws on a missing or empty value: that is a
 * programming error (the types already require every param), so it must fail loudly.
 */
export function buildPath(path: string, params: Record<string, PathValue> = {}): string {
  const { basePath } = splitPath(path);
  const built = basePath.replace(/\{([^}]+)\}/g, (_, name: string) => {
    const value = params[name];
    if (value === undefined || value === null || value === '') {
      throw new Error(`api: missing path param "${name}" for ${path}`);
    }
    return encodeURIComponent(String(value));
  });
  if (built.includes('{') || built.includes('}')) {
    throw new Error(`api: unresolved placeholder in ${path}`);
  }
  return built;
}

/**
 * Builds the query string ('' or '?a=1&b=x'). Undefined and null values are dropped. Fixed values from
 * the path hint come first and can't be overridden.
 */
export function buildQuery(path: string, query: Record<string, QueryValue> = {}): string {
  const { queryKeys, fixedQuery } = splitPath(path);
  const pairs: string[] = [];
  const seen = new Set<string>();
  for (const [key, value] of Object.entries(fixedQuery)) {
    pairs.push(`${encodeURIComponent(key)}=${encodeURIComponent(value)}`);
    seen.add(key);
  }
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || seen.has(key)) {
      continue;
    }
    if (__DEV__ && !queryKeys.includes(key)) {
      console.warn(`api: query key "${key}" is not in the spec hint of ${path}`);
    }
    pairs.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`);
  }
  return pairs.length ? `?${pairs.join('&')}` : '';
}

/** Path + query, relative to the API base URL. */
export function buildUrl(
  path: string,
  params?: Record<string, PathValue>,
  query?: Record<string, QueryValue>,
): string {
  return buildPath(path, params) + buildQuery(path, query);
}
