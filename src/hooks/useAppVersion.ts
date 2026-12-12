// The app's version name (Settings → Version). Each app passes it to AppRoot: shared has no native module for it.
import { createContext, useContext } from 'react';

export const AppVersionContext = createContext<string>('');

export function useAppVersion(): string {
  return useContext(AppVersionContext);
}
