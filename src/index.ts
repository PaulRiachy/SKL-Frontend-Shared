// Public entry of @skl/shared. Apps import from '@skl/shared/<path>' (or '@skl/shared/index').
export * from './theme';
export { Text, MAX_FONT_SCALE } from './components/primitives/Text';
export type { TextProps } from './components/primitives/Text';
export { Icon, isIconName, iconOrFallback } from './components/primitives/Icon';
export type { IconProps, IconName } from './components/primitives/Icon';
// Primitives (C10, Blueprint C03 C13 C14 C15 C17 C18 C29 C30 C31 C33).
export * from './components/primitives/Button';
export * from './components/primitives/IconButton';
export * from './components/primitives/TextField';
export * from './components/primitives/TextArea';
export * from './components/primitives/Card';
export * from './components/primitives/StatusBadge';
export * from './components/primitives/SubjectAvatar';
export * from './components/primitives/Checkbox';
export * from './components/primitives/Toggle';
export * from './components/primitives/FilterChips';
export * from './components/primitives/SegmentedControl';
export * from './components/data-display/ListRow';
export * from './components/data-display/ListGroup';
export * from './components/data-display/SectionHeader';
export * from './components/data-display/KeyValueCard';
export * from './components/data-display/KpiTile';
export * from './components/data-display/StatTiles';
export * from './components/data-display/HeroCard';
export * from './components/navigation/ScreenHeader';
export * from './components/navigation/CedarMark';
export * from './components/navigation/IdentityCard';
export * from './components/navigation/HomeHero';
export * from './components/navigation/QuickAccessGrid';
export * from './components/navigation/ChildCard';
export * from './components/navigation/DrawerMenu';
export * from './components/navigation/DrawerHeader';
export * from './components/navigation/DrawerItem';
export * from './components/navigation/DrawerSection';
export * from './components/navigation/DrawerFooter';
export { initialsOf } from './components/navigation/InitialsAvatar';
export * from './components/feedback/Callout';
export * from './components/feedback/Skeleton';
export * from './components/feedback/ErrorState';
export * from './components/feedback/EmptyState';
export * from './components/feedback/OfflineBanner';
export * from './components/overlays/BottomSheet';
export * from './components/overlays/Toast';
export * from './components/overlays/LanguageSheet';
export * from './components/domain/TimelineRow';
export * from './components/domain/NotificationRow';
export * from './components/layout/Screen';
export { haptics } from './utils/haptics';
export { prefs } from './store/mmkv';
// i18n, RTL, dates and formatting (C05).
export * from './i18n';
export { I18nProvider, useLanguage } from './i18n/I18nProvider';
export type { LanguageContextValue, SetLanguageResult } from './i18n/LanguageContext';
export { setLanguage, applyDirectionOnBoot } from './i18n/rtl';
export * from './utils/dates';
export * from './utils/format';
export { apiMode, isMockMode, apiBaseUrl } from './utils/env';
export type { ApiMode, MockScenario } from './utils/env';
// API layer (C06).
export * from './api';
export { useNow, currentNow } from './hooks/useNow';
export { useDelayedFlag } from './hooks/useDelayedFlag';
export { useNetworkStatus, isMockOffline, wireOnlineManager } from './hooks/useNetworkStatus';
export { mockClock, MOCK_NOW_ISO } from './mocks/clock';
// Mock backend (C07): installMocks() at app start unless API_MODE is live.
export { installMocks, setMockScenario, MOCK_SCENARIOS, DEMO_LOGINS } from './mocks';
// Detox launch args (C09): index.js calls applyLaunchArgs(role) before initI18n.
export { applyLaunchArgs, launchArgsReady, readLaunchArgs } from './dev/launchArgs';
export type { SklLaunchArgs } from './dev/launchArgs';
// Feature hooks (C07): config, home, help.
export * from './features/config/api';
export * from './features/home/api';
export * from './features/help/api';
// C13: auth recovery, timetable and notifications hooks; the Student home and notifications screens.
export * from './features/auth/api';
export * from './features/timetable/api';
export { splitToday, splitTodayAt, lessonsOn } from './features/timetable/today';
export type { TodaySplit } from './features/timetable/today';
export * from './features/notifications/api';
export { StudentHomeScreen } from './features/home/screens/StudentHomeScreen';
export { NotificationsScreen } from './features/notifications/screens/NotificationsScreen';
// Auth, session and navigation shell (C08).
export { AuthProvider, useAuth, registerLogoutCleanup } from './auth/AuthProvider';
export type { AuthState, AuthContextValue, SignInResult, SignOutReason } from './auth/AuthProvider';
export { roleGate } from './auth/roleGate';
export { loginErrorKey } from './auth/loginError';
export { RoleProvider, useRole } from './hooks/useRole';
export { AppRoot } from './navigation/AppRoot';
export type { AppRootProps } from './navigation/AppRoot';
export { createRoleDrawer } from './navigation/createRoleDrawer';
export type { RoleDrawerOptions } from './navigation/createRoleDrawer';
export { createPlaceholderScreen } from './navigation/PlaceholderScreen';
export { buildDrawerModel, labelForKey } from './navigation/drawerModel';
export { buildQuickAccessModel, DEFAULT_QUICK_ACCESS } from './navigation/quickAccessModel';
export type { QuickAccessModel, QuickAccessItemModel } from './navigation/quickAccessModel';
export { useBackHandler } from './navigation/useBackHandler';
export { createLinking, routeForTarget, RESET_PASSWORD_PATH } from './navigation/linking';
export type { RouteTarget } from './navigation/linking';
export { DrawerKeysContext, useDrawerKeys } from './navigation/drawerKeys';
// The C04 theme gallery stays importable for development: '@skl/shared/dev/ThemeGallery'.
