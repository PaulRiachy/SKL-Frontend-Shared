// "Saved offline" index (ARCHITECTURE §5, spec #27: "phone state, MMKV index of fileId → path").
// Lives in `skl.user`, so a logout wipes it (the files themselves: services/offlineFiles `deleteAllOffline`).
// Subscribable so rows and the viewer re-render when a file is saved or removed.
import { userStorage } from './mmkv';

export interface OfflineEntry {
  /** Absolute path on the phone (no `file://`). */
  path: string;
  name: string;
  contentType: string;
  sizeBytes: number;
  savedAt: string;
}

const KEY = 'offline.index';
const listeners = new Set<() => void>();

function readAll(): Record<string, OfflineEntry> {
  const raw = userStorage.getString(KEY);
  if (!raw) {
    return {};
  }
  try {
    return JSON.parse(raw) as Record<string, OfflineEntry>;
  } catch {
    return {};
  }
}

function writeAll(all: Record<string, OfflineEntry>): void {
  userStorage.set(KEY, JSON.stringify(all));
  for (const l of [...listeners]) {
    l();
  }
}

export const offlineIndex = {
  get(fileId: string): OfflineEntry | undefined {
    return readAll()[fileId];
  },
  set(fileId: string, entry: OfflineEntry): void {
    writeAll({ ...readAll(), [fileId]: entry });
  },
  remove(fileId: string): void {
    const all = readAll();
    if (fileId in all) {
      delete all[fileId];
      writeAll(all);
    }
  },
  list(): Record<string, OfflineEntry> {
    return readAll();
  },
  /** Forget everything (logout already clears `skl.user`; this also notifies listeners). */
  clear(): void {
    writeAll({});
  },
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};
