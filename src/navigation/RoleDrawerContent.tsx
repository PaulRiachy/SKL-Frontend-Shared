// Drawer content (ARCHITECTURE §7, blueprint "Drawer"). Groups, order, labels and icons come from
// GET /cms/config `sidebar`; counters from GET /badges; keys the app doesn't map are hidden.
// Interim UI until C12 (DrawerHeader, DrawerItem, DrawerFooter) and C11 (Dialog): the logout
// confirmation is the native Alert.
import React, { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { DrawerContentScrollView, type DrawerContentComponentProps } from '@react-navigation/drawer';
import { CommonActions, DrawerActions } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../auth/AuthProvider';
import { Icon, iconOrFallback } from '../components/primitives/Icon';
import { Text } from '../components/primitives/Text';
import { useBadges, useCmsConfig } from '../features/config/api';
import { useRole } from '../hooks/useRole';
import { useLanguage } from '../i18n/I18nProvider';
import { useTheme } from '../theme';
import { buildDrawerModel, type DrawerItemModel } from './drawerModel';

/** CONVENTIONS: a skeleton appears only after 300 ms. */
const SKELETON_DELAY_MS = 300;
const SKELETON_ROWS = 6;

function useDelayedFlag(on: boolean, delayMs: number): boolean {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (!on) {
      setShown(false);
      return;
    }
    const timer = setTimeout(() => setShown(true), delayMs);
    return () => clearTimeout(timer);
  }, [on, delayMs]);
  return shown;
}

export interface RoleDrawerContentProps extends DrawerContentComponentProps {
  knownKeys: ReadonlySet<string>;
}

export function RoleDrawerContent({ knownKeys, ...props }: RoleDrawerContentProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const role = useRole();
  const { language } = useLanguage();
  const { user, signOut } = useAuth();
  const cms = useCmsConfig(role, language);
  // Parents: per child, from the active child (C23). Until then no parent badges.
  const badges = useBadges(undefined, { enabled: role !== 'parent' });
  const groups = buildDrawerModel(cms.data?.sidebar, knownKeys, badges.data);
  const showSkeleton = useDelayedFlag(cms.isPending, SKELETON_DELAY_MS);
  const { state, navigation } = props;
  const activeKey = state.routes[state.index]?.name;

  const onItem = (key: string) => {
    const route = state.routes.find(r => r.name === key);
    if (!route) {
      return;
    }
    const event = navigation.emit({ type: 'drawerItemPress', target: route.key, canPreventDefault: true });
    if (!event.defaultPrevented) {
      navigation.dispatch({
        ...(key === activeKey ? DrawerActions.closeDrawer() : CommonActions.navigate(route.name, route.params)),
        target: state.key,
      });
    }
  };

  const onLogout = () => {
    Alert.alert(
      t('drawer.logoutTitle'),
      t('drawer.logoutBody'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('drawer.logout'),
          style: 'destructive',
          onPress: () => {
            signOut();
          },
        },
      ],
      { cancelable: true },
    );
  };

  const row = { minHeight: theme.layout.minTouch, paddingHorizontal: theme.space[3], borderRadius: theme.radius.input, gap: theme.space[3] };

  const renderItem = (item: DrawerItemModel) => {
    const focused = item.key === activeKey;
    const label = item.badge ? `${item.label}, ${t('drawer.badge', { count: item.badge })}` : item.label;
    return (
      <Pressable
        key={item.key}
        testID={`drawer.item.${item.key}`}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ selected: focused }}
        onPress={() => onItem(item.key)}
        style={({ pressed }) => [
          styles.row,
          row,
          { backgroundColor: focused ? theme.colors.accentSoft : pressed ? theme.colors.bg : 'transparent' },
        ]}
      >
        <Icon name={iconOrFallback(item.icon)} color={focused ? 'accent' : 'textMuted'} />
        <Text style={styles.grow} color={focused ? 'accent' : 'text'} numberOfLines={1}>
          {item.label}
        </Text>
        {item.badge ? (
          <View
            testID={`drawer.badge.${item.key}`}
            style={[styles.badge, { backgroundColor: theme.colors.accent, borderRadius: theme.radius.pill, paddingHorizontal: theme.space[2], minWidth: theme.space[5] }]}
          >
            <Text variant="caption" color="onAccent" tabular>
              {String(item.badge)}
            </Text>
          </View>
        ) : null}
      </Pressable>
    );
  };

  let body: React.ReactNode;
  if (groups.length > 0) {
    body = groups.map(group => (
      <View key={group.key} style={{ gap: theme.space[1], marginTop: theme.space[3] }}>
        {group.label ? (
          <Text variant="overline" color="textMuted" style={{ paddingHorizontal: theme.space[3] }}>
            {group.label}
          </Text>
        ) : null}
        {group.items.map(renderItem)}
      </View>
    ));
  } else if (cms.isPending) {
    body = showSkeleton
      ? Array.from({ length: SKELETON_ROWS }, (_, i) => (
          <View
            key={i}
            testID="drawer.skeleton"
            style={[row, { backgroundColor: theme.colors.border, marginTop: theme.space[2] }]}
          />
        ))
      : null;
  } else {
    body = (
      <View style={{ gap: theme.space[2], padding: theme.space[3] }}>
        <Text variant="bodySmall" color="textMuted">
          {t('drawer.menuError')}
        </Text>
        <Pressable
          testID="drawer.retry"
          accessibilityRole="button"
          accessibilityLabel={t('common.retry')}
          onPress={() => {
            cms.refetch();
          }}
          style={[styles.row, row, { borderWidth: StyleSheet.hairlineWidth, borderColor: theme.colors.border }]}
        >
          <Text color="accent">{t('common.retry')}</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={[styles.grow, { backgroundColor: theme.colors.surface }]}>
      <DrawerContentScrollView {...props} contentContainerStyle={{ paddingHorizontal: theme.space[3] }}>
        <View style={{ paddingHorizontal: theme.space[3], paddingVertical: theme.space[3], gap: theme.space[1] }}>
          <Text variant="title2" numberOfLines={1}>
            {user?.fullName ?? ''}
          </Text>
          <Text variant="caption" color="textMuted">
            {t(`auth.portal.${role}`)}
          </Text>
        </View>
        {body}
      </DrawerContentScrollView>
      <View
        style={{
          borderTopWidth: StyleSheet.hairlineWidth,
          borderTopColor: theme.colors.border,
          paddingHorizontal: theme.space[3],
          paddingTop: theme.space[2],
          paddingBottom: insets.bottom + theme.space[2],
        }}
      >
        <Pressable
          testID="drawer.logout"
          accessibilityRole="button"
          accessibilityLabel={t('drawer.logout')}
          onPress={onLogout}
          style={({ pressed }) => [styles.row, row, pressed ? { backgroundColor: theme.colors.dangerSoft } : null]}
        >
          <Icon name="log-out" color="danger" />
          <Text color="danger">{t('drawer.logout')}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  grow: { flex: 1 },
  badge: { alignItems: 'center' },
});
