// Device-only preferences (ARCHITECTURE §5): appearance now; language, biometrics, active child later.
// react-native-mmkv v4 swaps in an in-memory store under Jest automatically.
import { createMMKV } from 'react-native-mmkv';

export const prefsStorage = createMMKV({ id: 'skl.prefs' });

export interface PrefValues {
  appearance: 'light' | 'dark' | 'system';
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
