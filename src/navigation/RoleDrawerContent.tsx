// Drawer content (ARCHITECTURE §7): adapts the navigator to DrawerMenu (blueprint C08–C12).
// Groups, order, labels and icons come from GET /cms/config `sidebar`; counters from GET /badges; keys the
// app doesn't map are hidden (buildDrawerModel). Log out confirms in DrawerFooter, then signs out.
import React, { useEffect } from 'react';
import { CommonActions, DrawerActions } from '@react-navigation/native';
import { useDrawerStatus, type DrawerContentComponentProps } from '@react-navigation/drawer';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../auth/AuthProvider';
import { DrawerFooter } from '../components/navigation/DrawerFooter';
import { DrawerHeader } from '../components/navigation/DrawerHeader';
import { DrawerMenu } from '../components/navigation/DrawerMenu';
import { personInitials } from '../components/navigation/InitialsAvatar';
import { useToast } from '../components/overlays/Toast';
import { useBadges, useCmsConfig, useProfile } from '../features/config/api';
import { schoolNameOf } from '../features/config/cmsTexts';
import { useStudentHome } from '../features/home/api';
import { useActiveChild } from '../hooks/useActiveChild';
import { useRole } from '../hooks/useRole';
import { useLanguage } from '../i18n/I18nProvider';
import { CHILDREN_KEY } from './drawerKeys';
import { buildDrawerModel } from './drawerModel';

export interface RoleDrawerContentProps extends DrawerContentComponentProps {
  knownKeys: ReadonlySet<string>;
}

export function RoleDrawerContent({ knownKeys, state, navigation }: RoleDrawerContentProps) {
  const { t } = useTranslation();
  const role = useRole();
  const { language } = useLanguage();
  const { user, signOut } = useAuth();
  // A toast would sit on the Log out row: opening the drawer puts it away (C22).
  const { hide: hideToast } = useToast();
  const drawerOpen = useDrawerStatus() === 'open';
  useEffect(() => {
    if (drawerOpen) {
      hideToast();
    }
  }, [drawerOpen, hideToast]);
  const cms = useCmsConfig(role, language);
  // Parents: the active child's counters (C23); none until there is one.
  const { studentId: childId, children, openSwitcher } = useActiveChild();
  const badges = useBadges(childId, { enabled: role !== 'parent' || !!childId });
  const groups = buildDrawerModel(cms.data?.sidebar, knownKeys, badges.data);
  const activeKey = state.routes[state.index]?.name;
  // The display name ("Mr. Fadi Haddad"), as on Home; the account name until /me/profile is cached.
  const profile = useProfile();
  const name = profile.data?.displayName ?? user?.fullName ?? '';
  // Line 2 (C13): students "class · school" (class from their home, school from /me/profile; both
  // cached by Home); parents "Parent · 2 children · school" (blueprint C09). Teachers: the portal name until C29.
  const home = useStudentHome(role === 'student' ? user?.studentId : undefined);
  const school = schoolNameOf(cms.data?.school, language) || profile.data?.schoolName;
  const studentLine = [home.data?.student.class, school].filter(Boolean).join(' · ');
  const parentLine =
    role === 'parent' && children.length > 0
      ? [t('drawer.parentLine', { count: children.length }), school].filter(Boolean).join(' · ')
      : '';
  const line2 = (role === 'student' && studentLine) || parentLine || t(`auth.portal.${role}`);
  // Offline on a cold start with no cached config, TanStack pauses the query: show the error + retry
  // instead of an endless skeleton (CONVENTIONS offline state). Retry refetches once the network is back.
  const paused = cms.isPending && cms.fetchStatus === 'paused';

  const onSelect = (key: string) => {
    if (key === CHILDREN_KEY) {
      navigation.dispatch({ ...DrawerActions.closeDrawer(), target: state.key });
      openSwitcher();
      return;
    }
    const route = state.routes.find(r => r.name === key);
    if (!route) {
      return;
    }
    const event = navigation.emit({ type: 'drawerItemPress', target: route.key, canPreventDefault: true });
    if (!event.defaultPrevented) {
      // Without the route's params: those belong to the link that opened it (a homework, a lesson), not to the drawer.
      navigation.dispatch({
        ...(key === activeKey ? DrawerActions.closeDrawer() : CommonActions.navigate(route.name)),
        target: state.key,
      });
    }
  };

  return (
    <DrawerMenu
      header={
        <DrawerHeader
          initials={personInitials(name)}
          name={name}
          line2={line2}
          // Parents: the header opens My profile (prototype P `.drawer-head` @502).
          onPress={role === 'parent' && knownKeys.has('profile') ? () => onSelect('profile') : undefined}
        />
      }
      groups={groups}
      activeKey={activeKey}
      onSelect={onSelect}
      loading={cms.isPending && !paused}
      error={cms.isError || paused}
      onRetry={() => {
        cms.refetch();
      }}
      footer={
        <DrawerFooter
          onLogout={() => {
            signOut();
          }}
        />
      }
    />
  );
}
