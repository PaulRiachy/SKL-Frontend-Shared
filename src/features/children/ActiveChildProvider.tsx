// Parent app only (createRoleDrawer mounts it): the active child and the #39 Child switcher sheet.
// - The choice is kept in `skl.user` (MMKV), so logout and session expiry wipe it with the rest (AuthProvider).
// - No stored choice, or a child that is no longer linked: the primary child, else the first.
import React, { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { ChildSummary } from '../../api/types/config';
import { useToast } from '../../components/overlays/Toast';
import { ActiveChildContext, type ActiveChildValue } from '../../hooks/useActiveChild';
import { userStorage } from '../../store/mmkv';
import { useChildren } from '../config/api';
import { ChildSwitcherSheet } from './components/ChildSwitcherSheet';

export const ACTIVE_CHILD_KEY = 'activeChild';

const NONE: ChildSummary[] = [];

export function pickActiveChild(children: ChildSummary[], storedId: string | undefined): ChildSummary | undefined {
  return children.find(c => c.studentId === storedId) ?? children.find(c => c.isPrimary) ?? children[0];
}

export function ActiveChildProvider({ children: content }: { children: React.ReactNode }) {
  const { t } = useTranslation();
  const toast = useToast();
  const { hide: hideToast } = toast;
  const query = useChildren();
  const [storedId, setStoredId] = useState(() => userStorage.getString(ACTIVE_CHILD_KEY));
  const [epoch, setEpoch] = useState(0);
  const [switcherOpen, setSwitcherOpen] = useState(false);

  const list = query.data ?? NONE;
  const child = pickActiveChild(list, storedId);
  // Until the list answers, trust the stored id: Home can load at once on a cold start.
  const studentId = query.data ? child?.studentId : storedId;

  const setActiveChild = useCallback(
    (id: string) => {
      const next = list.find(c => c.studentId === id);
      if (!next || id === studentId) {
        return;
      }
      userStorage.set(ACTIVE_CHILD_KEY, id);
      setStoredId(id);
      setEpoch(n => n + 1);
      toast.show({ message: t('home.child.nowViewing', { name: next.firstName }), tone: 'success' });
    },
    [list, studentId, t, toast],
  );

  const { refetch } = query;
  const openSwitcher = useCallback(() => {
    hideToast(); // it would sit on the last child's card
    setSwitcherOpen(true);
    refetch(); // today's attendance may have changed
  }, [hideToast, refetch]);

  const value = useMemo<ActiveChildValue>(
    () => ({ studentId, child, children: list, query, epoch, setActiveChild, openSwitcher }),
    [studentId, child, list, query, epoch, setActiveChild, openSwitcher],
  );

  return (
    <ActiveChildContext.Provider value={value}>
      {content}
      <ChildSwitcherSheet visible={switcherOpen} onClose={() => setSwitcherOpen(false)} />
    </ActiveChildContext.Provider>
  );
}
