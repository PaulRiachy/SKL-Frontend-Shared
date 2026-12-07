// The app's role (ADR-001: one role per app). Set once by AppRoot; shared screens branch on it.
import { createContext, createElement, useContext, type ReactNode } from 'react';
import type { Role } from '../theme/roleThemes';

const RoleContext = createContext<Role | null>(null);

export function RoleProvider({ role, children }: { role: Role; children: ReactNode }) {
  return createElement(RoleContext.Provider, { value: role }, children);
}

export function useRole(): Role {
  const role = useContext(RoleContext);
  if (!role) {
    throw new Error('useRole() must be used inside <RoleProvider> (AppRoot)');
  }
  return role;
}
