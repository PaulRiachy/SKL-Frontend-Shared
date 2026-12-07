// The signed-in navigator of an app (ARCHITECTURE §7): a drawer whose items come from the CMS.
// - Routes stay in code: every key the app maps is ALWAYS a drawer route (the navigator never remounts
//   when the config arrives); the CMS only decides what the drawer lists, in which group and order.
// - Each drawer route is its own native stack (root screen with the menu header); later cards add
//   detail screens to a key's stack.
// - No drawerPosition: React Navigation follows the layout direction, so the drawer opens from the
//   right in Arabic. Android back: closes the drawer, then goes to Home (`firstRoute`), then exits.
import React, { useMemo } from 'react';
import { Pressable } from 'react-native';
import { useTranslation } from 'react-i18next';
import { createDrawerNavigator, type DrawerContentComponentProps } from '@react-navigation/drawer';
import { DrawerActions, useNavigation } from '@react-navigation/native';
import { createNativeStackNavigator, type NativeStackNavigationOptions } from '@react-navigation/native-stack';
import { Icon } from '../components/primitives/Icon';
import { useCmsConfig } from '../features/config/api';
import { useRole } from '../hooks/useRole';
import { useLanguage } from '../i18n/I18nProvider';
import { useTheme } from '../theme';
import { labelForKey } from './drawerModel';
import { RoleDrawerContent } from './RoleDrawerContent';

export interface RoleDrawerOptions<K extends string> {
  /** CMS key → root screen of that key. Keys missing here are hidden from the drawer. */
  screens: Record<K, React.ComponentType>;
  /** Default: 'home'. */
  initialRouteName?: K;
}

function MenuButton({ routeKey }: { routeKey: string }) {
  const navigation = useNavigation();
  const theme = useTheme();
  const { t } = useTranslation();
  return (
    <Pressable
      testID={`${routeKey}.menu`}
      accessibilityRole="button"
      accessibilityLabel={t('drawer.open')}
      hitSlop={theme.space[2]}
      style={{ marginEnd: theme.space[4] }}
      onPress={() => navigation.dispatch(DrawerActions.openDrawer())}
    >
      <Icon name="menu" />
    </Pressable>
  );
}

/** Root-screen header: the CMS label as title, the menu button at the start. */
function useRootHeaderOptions(routeKey: string): NativeStackNavigationOptions {
  const theme = useTheme();
  const role = useRole();
  const { language } = useLanguage();
  const cms = useCmsConfig(role, language);
  const title = labelForKey(cms.data, routeKey) ?? '';
  return useMemo(
    () => ({
      title,
      headerLeft: () => <MenuButton routeKey={routeKey} />,
      headerStyle: { backgroundColor: theme.colors.surface },
      headerTintColor: theme.colors.text,
      headerTitleStyle: {
        fontFamily: theme.type.title2.fontFamily,
        fontSize: theme.type.title2.fontSize,
        color: theme.colors.text,
      },
      headerShadowVisible: false,
      contentStyle: { backgroundColor: theme.colors.bg },
    }),
    [title, routeKey, theme],
  );
}

export function createRoleDrawer<K extends string>({ screens, initialRouteName }: RoleDrawerOptions<K>): React.ComponentType {
  const Drawer = createDrawerNavigator();
  const Stack = createNativeStackNavigator();
  const keys = Object.keys(screens) as K[];
  const knownKeys: ReadonlySet<string> = new Set(keys);

  const stacks = keys.map(key => {
    const Root = screens[key];
    function KeyStack() {
      const options = useRootHeaderOptions(key);
      return (
        <Stack.Navigator>
          <Stack.Screen name={`${key}.root`} component={Root} options={options} />
        </Stack.Navigator>
      );
    }
    KeyStack.displayName = `Stack(${key})`;
    return { key, component: KeyStack };
  });

  const start: string = initialRouteName ?? (knownKeys.has('home') ? 'home' : keys[0]);
  const renderContent = (props: DrawerContentComponentProps) => <RoleDrawerContent {...props} knownKeys={knownKeys} />;

  function RoleDrawer() {
    const theme = useTheme();
    return (
      <Drawer.Navigator
        initialRouteName={start}
        backBehavior="firstRoute"
        drawerContent={renderContent}
        screenOptions={{
          headerShown: false,
          drawerType: 'front',
          drawerStyle: { backgroundColor: theme.colors.surface },
        }}
      >
        {stacks.map(s => (
          <Drawer.Screen key={s.key} name={s.key} component={s.component} />
        ))}
      </Drawer.Navigator>
    );
  }
  RoleDrawer.displayName = 'RoleDrawer';
  return RoleDrawer;
}
