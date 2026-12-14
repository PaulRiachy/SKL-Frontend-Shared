// Which child a parent is looking at (C23, ADR-031). Every parent request passes `studentId` from here.
// ActiveChildProvider (features/children) fills it for the parent app; elsewhere the value is inert.
import { createContext, useContext } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import type { ChildSummary } from '../api/types/config';

export interface ActiveChildValue {
  /** The active child's id. Known at once on a cold start (stored), before GET /me/children answers. */
  studentId: string | undefined;
  /** The active child, once the list is loaded. */
  child: ChildSummary | undefined;
  children: ChildSummary[];
  /** GET /me/children, for loading and error states. Undefined outside the parent app. */
  query: UseQueryResult<ChildSummary[]> | undefined;
  /** Goes up on every switch: root screens remount on it, so filters and open sheets reset. */
  epoch: number;
  /** Switches and says "Now viewing Maya". Does nothing for the current child or one that isn't linked. */
  setActiveChild: (studentId: string) => void;
  /** Opens the #39 Child switcher sheet. */
  openSwitcher: () => void;
}

const INERT: ActiveChildValue = {
  studentId: undefined,
  child: undefined,
  children: [],
  query: undefined,
  epoch: 0,
  setActiveChild: () => undefined,
  openSwitcher: () => undefined,
};

export const ActiveChildContext = createContext<ActiveChildValue>(INERT);

export function useActiveChild(): ActiveChildValue {
  return useContext(ActiveChildContext);
}
