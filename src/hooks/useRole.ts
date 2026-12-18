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

const PARENT_COPY = { context: 'parent' } as const;
const TEACHER_COPY = { context: 'teacher' } as const;
const DEFAULT_COPY = {} as const;

/**
 * i18next options for copy that speaks to the student ("Your work"): `t('homework.sheet.yourWork', copy)` takes
 * `yourWork_parent` in the parent app, and the plain key elsewhere or when there is no parent version (C24).
 */
export function useCopyContext(): { context?: 'parent' | 'teacher' } {
  const role = useContext(RoleContext);
  return role === 'parent' ? PARENT_COPY : role === 'teacher' ? TEACHER_COPY : DEFAULT_COPY;
}
