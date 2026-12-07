// MMKV stores (ARCHITECTURE §5). Two instances, split by what survives a logout:
// - `skl.prefs`: device preferences (appearance, language; biometrics later). Kept on logout.
// - `skl.user`: data that belongs to the signed-in user (CMS config cache; active child and offline
//   index later). Wiped on logout and on session expiry (AuthProvider).
// Under Jest, jest.setup.js swaps in an in-memory store.
import { createMMKV } from 'react-native-mmkv';

export const prefsStorage = createMMKV({ id: 'skl.prefs' });

export const userStorage = createMMKV({ id: 'skl.user' });

export interface PrefValues {
  appearance: 'light' | 'dark' | 'system';
  /** App language override (C05). Absent = follow the device language. */
  language: 'en' | 'ar' | 'fr';
  /** Language whose layout direction the last boot tried to fix with a restart (loop guard). */
  directionFixFor: 'en' | 'ar' | 'fr';
}
export type PrefKey = keyof PrefValues;

export const prefs = {
  get<K extends PrefKey>(key: K): PrefValues[K] | undefined {
    return prefsStorage.getString(key) as PrefValues[K] | undefined;
  },
  set<K extends PrefKey>(key: K, value: PrefValues[K]): void {
    prefsStorage.set(key, value);
  },
  remove(key: PrefKey): void {
    prefsStorage.remove(key);
  },
};
