// Views made offline (spec #80: "offline copy: when back online"). POST /materials/{id}/views is fire and
// forget; when the phone is offline the materialId waits here and is sent when it comes back online
// (features/materials `useFlushPendingViews`). Idempotent on the server, so a duplicate send is harmless.
// In `skl.user`: a logout drops the queue with the rest of the user's data.
import { userStorage } from './mmkv';

const KEY = 'materials.pendingViews';

function read(): string[] {
  const raw = userStorage.getString(KEY);
  if (!raw) {
    return [];
  }
  try {
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export const pendingViews = {
  list: read,
  add(materialId: string): void {
    const all = read();
    if (!all.includes(materialId)) {
      userStorage.set(KEY, JSON.stringify([...all, materialId]));
    }
  },
  remove(materialId: string): void {
    userStorage.set(KEY, JSON.stringify(read().filter(id => id !== materialId)));
  },
};
