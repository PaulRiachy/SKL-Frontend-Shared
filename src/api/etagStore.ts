// ETag cache for `etag: true` entries (GET /cms/config, spec §3). `api.call` sends If-None-Match only
// when a body is cached, and turns a 304 into that body, so callers always get the data.
// The default store is in memory; the config card plugs in an MMKV-backed one so it survives restarts.

export interface EtagEntry {
  etag: string;
  body: unknown;
}

export interface EtagStore {
  get(url: string): EtagEntry | undefined;
  set(url: string, entry: EtagEntry): void;
  clear(): void;
}

export function createMemoryEtagStore(): EtagStore {
  const map = new Map<string, EtagEntry>();
  return {
    get: url => map.get(url),
    set: (url, entry) => {
      map.set(url, entry);
    },
    clear: () => map.clear(),
  };
}
