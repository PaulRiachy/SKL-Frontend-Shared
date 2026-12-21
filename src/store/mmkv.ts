// MMKV stores (ARCHITECTURE §5). Two instances, split by what survives a logout:
// - `skl.prefs`: device preferences (appearance, language, biometrics). Kept on logout, except
//   biometrics, which belongs to the saved session (services/biometrics.ts).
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
  /** Biometric unlock at app start (C21). Absent = off. */
  biometrics: 'on';
  /** The push token of the last session could not be deleted yet (C39, services/push.ts). */
  pushTokenStale: 'on';
  /** Sign-in texts from the CMS, JSON per language: the config itself needs a session (ADR-070). */
  cmsSignInTexts: string;
  /** Id of the last opened push, so it never opens twice (C39, features/push/tapInbox.ts). */
  lastPushTap: string;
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
