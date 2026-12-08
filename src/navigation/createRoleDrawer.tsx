// The signed-in navigator of an app (ARCHITECTURE §7): a drawer whose items come from the CMS.
// - Routes stay in code: every key the app maps is ALWAYS a drawer route (the navigator never remounts
//   when the config arrives); the CMS only decides what the drawer lists, in which group and order.
// - Each drawer route is its own native stack (the root screen draws a menu ScreenHeader); later cards add
//   detail screens to a key's stack.
// - No drawerPosition: React Navigation follows the layout direction, so the drawer opens from the
//   right in Arabic. Android back: closes the drawer, then goes to Home (`firstRoute`), then exits.
import React, { useMemo } from 'react';
import { PixelRatio, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { createDrawerNavigator, type DrawerContentComponentProps } from '@react-navigation/drawer';
import { createNativeStackNavigator, type NativeStackNavigationOptions } from '@react-navigation/native-stack';
import { useTheme } from '../theme';
import { DrawerKeysContext } from './drawerKeys';
import { RoleDrawerContent } from './RoleDrawerContent';

export interface RoleDrawerOptions<K extends string> {
  /** CMS key → root screen of that key. Keys missing here are hidden from the drawer. */
  screens: Record<K, React.ComponentType>;
  /** Default: 'home'. */
  initialRouteName?: K;
}

/** Root screens draw their own ScreenHeader (C11 `Screen`), so the native stack header is off. */
function useRootScreenOptions(): NativeStackNavigationOptions {
  const theme = useTheme();
  return useMemo(() => ({ headerShown: false, contentStyle: { backgroundColor: theme.colors.bg } }), [theme]);
}

export function createRoleDrawer<K extends string>({ screens, initialRouteName }: RoleDrawerOptions<K>): React.ComponentType {
  const Drawer = createDrawerNavigator();
  const Stack = createNativeStackNavigator();
  const keys = Object.keys(screens) as K[];
  const knownKeys: ReadonlySet<string> = new Set(keys);

  const stacks = keys.map(key => {
    const Root = screens[key];
    function KeyStack() {
      const options = useRootScreenOptions();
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
    const { width } = useWindowDimensions();
    const insets = useSafeAreaInsets();
    const panel = theme.layout.drawer;
    return (
      <DrawerKeysContext.Provider value={knownKeys}>
      <Drawer.Navigator
        initialRouteName={start}
        backBehavior="firstRoute"
        drawerContent={renderContent}
        screenOptions={{
          headerShown: false,
          drawerType: 'front',
          // Prototype `.drawer`: 82 % of the screen, at most 300. Rounded to a whole physical pixel: on a
          // fractional density (e.g. 2.625) 300 dp ends on a half pixel and the closed drawer's edge
          // anti-aliases one pixel column into view (seen on the phone in C12).
          drawerStyle: {
            backgroundColor: theme.colors.surface,
            // The panel starts below the status bar, like the ScreenHeader card (ADR-018, user design).
            marginTop: insets.top,
            overflow: 'hidden',
            borderTopEndRadius: theme.radius.card,
            width: PixelRatio.roundToNearestPixel(Math.min(width * panel.widthRatio, panel.maxWidth)),
          },
        }}
      >
        {stacks.map(s => (
          <Drawer.Screen key={s.key} name={s.key} component={s.component} />
        ))}
      </Drawer.Navigator>
      </DrawerKeysContext.Provider>
    );
  }
  RoleDrawer.displayName = 'RoleDrawer';
  return RoleDrawer;
}
