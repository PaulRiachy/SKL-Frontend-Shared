// The signed-in navigator of an app (ARCHITECTURE §7): a drawer whose items come from the CMS.
// - Routes stay in code: every key the app maps is ALWAYS a drawer route (the navigator never remounts
//   when the config arrives); the CMS only decides what the drawer lists, in which group and order.
// - Each drawer route is its own native stack (the root screen draws a menu ScreenHeader). A key can add
//   detail screens: `{ root, details: { 'reportCards.detail': ReportCardScreen } }` (C17); a detail draws a back
//   ScreenHeader and is reached with `navigation.navigate('reportCards.detail', params)` from its root.
//   To open another key with params (a homework, a lesson), use `openDrawerKey`.
// - Parent app (C23, ADR-031): the active child lives around the navigator. Switching child pops every open
//   stack to its root and remounts the root screens, so nothing of the previous child stays on screen.
//   The key `children` (option `childSwitcher`) opens the switcher sheet; it has no route. A section about a child waits for one (ChildGate, C24).
// - No drawerPosition: React Navigation follows the layout direction, so the drawer opens from the
//   right in Arabic. Android back: closes the drawer, then goes to Home (`firstRoute`), then exits.
import React, { useEffect, useMemo, useRef } from 'react';
import { PixelRatio, useWindowDimensions } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, type NavigationProp, type ParamListBase } from '@react-navigation/native';
import { createDrawerNavigator, type DrawerContentComponentProps } from '@react-navigation/drawer';
import { createNativeStackNavigator, type NativeStackNavigationOptions } from '@react-navigation/native-stack';
import { ActiveChildProvider } from '../features/children/ActiveChildProvider';
import { ChatRealtime } from '../features/messaging/realtime';
import { PushRouter } from '../features/push/PushRouter';
import { useActiveChild } from '../hooks/useActiveChild';
import { useTheme } from '../theme';
import { ChildGate } from './ChildGate';
import { CHILDREN_KEY, DrawerKeysContext } from './drawerKeys';
import { isDrawerKeyAvailable } from './unavailableKeys';
import { rootRouteFor } from './openDrawerKey';
import { RoleDrawerContent } from './RoleDrawerContent';

/** A key's stack: its root screen plus detail screens (route name → screen). */
export interface RoleDrawerStack {
  root: React.ComponentType;
  /** Details read their params with `useRoute()`, so they take no props. */
  details?: Record<string, React.ComponentType>;
}

export type RoleDrawerScreen = React.ComponentType | RoleDrawerStack;

const isStack = (s: RoleDrawerScreen): s is RoleDrawerStack => typeof s === 'object' && s !== null && 'root' in s;

export interface RoleDrawerOptions<K extends string> {
  /** CMS key → root screen (or root + details) of that key. Keys missing here are hidden from the drawer. */
  screens: Record<K, RoleDrawerScreen>;
  /** Default: 'home'. */
  initialRouteName?: K;
  /** Parent app: an active child, its switcher sheet and the `children` key that opens it. */
  childSwitcher?: boolean;
  /** With `childSwitcher`: keys that also work with no active child (Home, the account). The others wait for one. */
  withoutChild?: readonly NoInfer<K>[];
}

/** A key's root screen. On a child switch it closes the details above it and starts afresh (C23). */
function withChildReset(Root: React.ComponentType, gateKey?: string): React.ComponentType {
  function ResettableRoot() {
    const { epoch } = useActiveChild();
    const navigation = useNavigation<NavigationProp<ParamListBase> & { popToTop: () => void }>();
    const seen = useRef(epoch);
    useEffect(() => {
      if (seen.current !== epoch) {
        seen.current = epoch;
        if (navigation.getState().index > 0) {
          navigation.popToTop();
        }
      }
    }, [epoch, navigation]);
    const root = <Root key={epoch} />;
    return gateKey ? <ChildGate screenKey={gateKey}>{root}</ChildGate> : root;
  }
  ResettableRoot.displayName = `ChildReset(${Root.displayName ?? Root.name})`;
  return ResettableRoot;
}

/** Root screens draw their own ScreenHeader (C11 `Screen`), so the native stack header is off. */
function useRootScreenOptions(): NativeStackNavigationOptions {
  const theme = useTheme();
  return useMemo(() => ({ headerShown: false, contentStyle: { backgroundColor: theme.colors.bg } }), [theme]);
}

export function createRoleDrawer<K extends string>({
  screens,
  initialRouteName,
  childSwitcher = false,
  withoutChild = [],
}: RoleDrawerOptions<K>): React.ComponentType {
  const Drawer = createDrawerNavigator();
  const Stack = createNativeStackNavigator();
  const keys = Object.keys(screens) as K[];
  const shown = keys.filter(isDrawerKeyAvailable);
  const knownKeys: ReadonlySet<string> = new Set(childSwitcher ? [...shown, CHILDREN_KEY] : shown);

  const stacks = keys.map(key => {
    const entry = screens[key];
    // A function component is never a stack object, but TS cannot narrow the union's else branch.
    const RootScreen: React.ComponentType = isStack(entry) ? entry.root : (entry as React.ComponentType);
    const Root = childSwitcher ? withChildReset(RootScreen, withoutChild.includes(key) ? undefined : key) : RootScreen;
    const details = isStack(entry) ? Object.entries(entry.details ?? {}) : [];
    function KeyStack() {
      const options = useRootScreenOptions();
      return (
        <Stack.Navigator>
          <Stack.Screen name={rootRouteFor(key)} component={Root} options={options} />
          {details.map(([name, Detail]) => (
            <Stack.Screen key={name} name={name} component={Detail} options={options} />
          ))}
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
    const { t } = useTranslation();
    const { width } = useWindowDimensions();
    const insets = useSafeAreaInsets();
    const panel = theme.layout.drawer;
    const drawer = (
      <DrawerKeysContext.Provider value={knownKeys}>
      <ChatRealtime />
      <PushRouter />
      <Drawer.Navigator
        initialRouteName={start}
        backBehavior="firstRoute"
        drawerContent={renderContent}
        screenOptions={{
          headerShown: false,
          drawerType: 'front',
          overlayAccessibilityLabel: t('drawer.close'),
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
    return childSwitcher ? <ActiveChildProvider>{drawer}</ActiveChildProvider> : drawer;
  }
  RoleDrawer.displayName = 'RoleDrawer';
  return RoleDrawer;
}
