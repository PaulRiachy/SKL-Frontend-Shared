// Opens a notification's target: from the feed (#05) and from a tapped push (C39). A parent's target switches the
// child first. Returns false when this app can't open it: an unknown screen, or a child that isn't linked.
import { useCallback } from 'react';
import type { NavigationProp, ParamListBase } from '@react-navigation/native';
import type { NotificationTarget } from '../api/types/notifications';
import { useActiveChild } from '../hooks/useActiveChild';
import { useRole } from '../hooks/useRole';
import { useDrawerKeys } from './drawerKeys';
import { routeForTarget } from './linking';
import { openDrawerKey } from './openDrawerKey';

export type DrawerNavigation = Pick<NavigationProp<ParamListBase>, 'navigate'>;

export function useOpenTarget(
  navigation: DrawerNavigation,
): (target: NotificationTarget | null | undefined, studentId?: string | null) => boolean {
  const role = useRole();
  const knownKeys = useDrawerKeys();
  const { children, setActiveChild } = useActiveChild();
  return useCallback(
    (target, studentId) => {
      const route = routeForTarget(target, role);
      const child = role === 'parent' ? studentId : null; // null: school-wide, or not a parent
      if (!route || !knownKeys.has(route.name) || (child && !children.some(c => c.studentId === child))) {
        return false;
      }
      if (child) {
        setActiveChild(child); // does nothing when it is the active one
      }
      openDrawerKey(navigation, route.name, route.params);
      return true;
    },
    [navigation, role, knownKeys, children, setActiveChild],
  );
}
