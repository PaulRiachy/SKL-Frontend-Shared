// The drawer keys an app maps (createRoleDrawer `screens`). Home uses them to show only the quick-access
// tiles that lead somewhere (buildQuickAccessModel), and notification targets to skip unknown keys.
import { createContext, useContext } from 'react';

export const DrawerKeysContext = createContext<ReadonlySet<string>>(new Set());

export function useDrawerKeys(): ReadonlySet<string> {
  return useContext(DrawerKeysContext);
}
