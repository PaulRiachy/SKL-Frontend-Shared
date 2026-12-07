// Central TanStack query keys (ARCHITECTURE §5, API-LAYER §5 step 3).
// Shape: [module, name, pathParams, query]. `qk.<module>.all` invalidates a whole module.
// Module cards add named factories here, e.g. `homework.forStudent: (studentId, termId?) => …`.
import type { AnyEndpoint, PathValue, QueryValue } from './def';
import { endpoints } from './endpoints';
import type { EndpointModule } from './endpoints';

export type QueryKey = readonly unknown[];

function compact<T extends Record<string, unknown>>(o: T | undefined): Partial<T> {
  const out: Partial<T> = {};
  if (o) {
    for (const [k, v] of Object.entries(o) as [keyof T, T[keyof T]][]) {
      if (v !== undefined && v !== null) {
        out[k] = v;
      }
    }
  }
  return out;
}

/** A key for any registry entry: `keyFor(endpoints.grades.forStudent, { path: { studentId }, query: { termId } })`. */
export function keyFor(
  entry: AnyEndpoint,
  args: { path?: Record<string, PathValue>; query?: Record<string, QueryValue> } = {},
): QueryKey {
  return [entry.module, entry.name, compact(args.path), compact(args.query)] as const;
}

type ModuleRoots = { readonly [M in EndpointModule]: { readonly all: readonly [M] } };

const roots = Object.fromEntries(
  Object.keys(endpoints).map(m => [m, { all: [m] as const }]),
) as unknown as ModuleRoots;

export const qk = {
  ...roots,
  files: {
    ...roots.files,
    /** Signed download link for one file (api/files.ts). */
    url: (fileId: string) => ['files', 'url', fileId] as const,
  },
} as const;
