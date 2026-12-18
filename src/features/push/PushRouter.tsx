// Opens the tapped notification (C39). Mounted inside the signed-in navigator (createRoleDrawer), so a tap waits by
// itself for sign-in and the lock screen. Renders nothing.
// A screen the app doesn't have, or a child that isn't linked, opens Notifications.
import { useEffect, useMemo, useSyncExternalStore } from 'react';
import { useBottomSheetModal } from '@gorhom/bottom-sheet';
import { useNavigation, type NavigationProp, type ParamListBase } from '@react-navigation/native';
import { useQueryClient } from '@tanstack/react-query';
import { useActiveChild } from '../../hooks/useActiveChild';
import { useRole } from '../../hooks/useRole';
import { useOpenTarget, type DrawerNavigation } from '../../navigation/useOpenTarget';
import { useMarkNotificationRead } from '../notifications/api';
import { refreshAfterPush } from './refresh';
import { clearTap, pendingTap, subscribeTaps } from './tapInbox';

export function PushRouter(): null {
  const role = useRole();
  const root = useNavigation<NavigationProp<ParamListBase>>();
  const client = useQueryClient();
  const { query: childrenQuery } = useActiveChild();
  const { dismissAll } = useBottomSheetModal();
  const { mutate: markRead } = useMarkNotificationRead();
  const tap = useSyncExternalStore(subscribeTaps, pendingTap);

  // This component sits beside the drawer, not in it: go through the root route that holds it (RootNavigator).
  // `initial: false` keeps Home under the opened screen, so Android back goes there and not out of the app.
  const drawer = useMemo(
    () =>
      ({
        navigate: (key: string, params?: object) => root.navigate('app', { screen: key, params, initial: false }),
      } as DrawerNavigation),
    [root],
  );
  const openTarget = useOpenTarget(drawer);

  const waiting = role === 'parent' && !!tap?.studentId && !!childrenQuery?.isPending;
  useEffect(() => {
    if (!tap || waiting) {
      return;
    }
    clearTap();
    dismissAll();
    if (tap.notificationId) {
      markRead(tap.notificationId);
    }
    refreshAfterPush(client, tap).catch(() => undefined);
    if (!openTarget(tap.target, tap.studentId)) {
      drawer.navigate('notifications');
    }
  }, [tap, waiting, dismissAll, markRead, client, openTarget, drawer]);
  return null;
}
