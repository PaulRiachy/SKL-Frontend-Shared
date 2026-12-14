// The drawer keys an app maps (createRoleDrawer `screens`). Home uses them to show only the quick-access
// tiles that lead somewhere (buildQuickAccessModel), and notification targets to skip unknown keys.
import { createContext, useContext } from 'react';

/** The parent drawer's "Children" row and Home tile: an action (opens the #39 switcher sheet), never a route. */
export const CHILDREN_KEY = 'children';

export const DrawerKeysContext = createContext<ReadonlySet<string>>(new Set());

export function useDrawerKeys(): ReadonlySet<string> {
  return useContext(DrawerKeysContext);
}
