// What a screen that pages through keys (weeks, months, tabs) last showed. `keepPreviousData` covers the load, but
// when the new key fails TanStack drops it, and the arrows or tabs would go with it. The screen falls back to this
// and says the error next to them, so the student can always go back (C22).
import { useEffect, useRef } from 'react';

/**
 * `loaded`: the current key's own data, undefined while it loads or after it failed (never placeholder data).
 * `owner`: whose data it is (a studentId). Another owner's data is never returned.
 */
export function useLastShown<T>(loaded: T | undefined, owner: string | undefined): T | undefined {
  const last = useRef<{ owner: string | undefined; data: T } | undefined>(undefined);
  useEffect(() => {
    if (loaded !== undefined) {
      last.current = { owner, data: loaded };
    }
  }, [loaded, owner]);
  if (loaded !== undefined) {
    return loaded;
  }
  return last.current?.owner === owner ? last.current?.data : undefined;
}
