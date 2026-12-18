// The last tapped notification, held until the app can open it (C39): after sign-in, the lock screen and, for a
// parent, the list of children. Outside React: a tap can arrive before the first render.
import { prefs } from '../../store/mmkv';
import { parsePush, type ParsedPush } from './payload';

let pending: ParsedPush | null = null;
const listeners = new Set<() => void>();

function emit(): void {
  listeners.forEach(l => l());
}

export interface Tap {
  id: string;
  data: unknown;
}

/**
 * The same tap can be reported twice, and Android hands the push that started the app back after the restart
 * into Arabic. `unique` ids (one per push) are therefore opened once; a reminder keeps its id between firings.
 */
export function offerTap({ id, data }: Tap, { unique = true }: { unique?: boolean } = {}): void {
  if (unique) {
    if (prefs.get('lastPushTap') === id) {
      return;
    }
    prefs.set('lastPushTap', id);
  }
  pending = parsePush(data);
  emit();
}

export const pendingTap = (): ParsedPush | null => pending;

export function clearTap(): void {
  pending = null;
  emit();
}

export function subscribeTaps(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
