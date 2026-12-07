// MMKV-backed ETag cache (ADR-011, ADR-013): GET /cms/config survives restarts, so a cold start
// (offline too) shows the real drawer at once, and the next request sends If-None-Match.
// It lives in the per-user store (`skl.user`), so logout wipes it.
import type { MMKV } from 'react-native-mmkv';
import type { EtagEntry, EtagStore } from '../api/etagStore';
import { userStorage } from './mmkv';

const PREFIX = 'etag:';

function isEntry(v: unknown): v is EtagEntry {
  return typeof v === 'object' && v !== null && typeof (v as EtagEntry).etag === 'string' && 'body' in v;
}

export function createMmkvEtagStore(storage: MMKV = userStorage): EtagStore {
  return {
    get(url) {
      const raw = storage.getString(PREFIX + url);
      if (!raw) {
        return undefined;
      }
      try {
        const parsed: unknown = JSON.parse(raw);
        return isEntry(parsed) ? parsed : undefined;
      } catch {
        storage.remove(PREFIX + url);
        return undefined;
      }
    },
    set(url, entry) {
      storage.set(PREFIX + url, JSON.stringify(entry));
    },
    clear() {
      for (const key of storage.getAllKeys()) {
        if (key.startsWith(PREFIX)) {
          storage.remove(key);
        }
      }
    },
  };
}
