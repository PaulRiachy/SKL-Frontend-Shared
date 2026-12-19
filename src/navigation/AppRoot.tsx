// The whole app below `App.tsx` (ARCHITECTURE §4–5): `<AppRoot role="student" drawer={StudentDrawer} />`.
// SafeArea → GestureHandler → I18n → Theme(role) → QueryClient → Auth → Push → Toast → BottomSheetModal → Navigation.
// Toast wraps the sheet provider so a toast draws above an open sheet.
import React, { useEffect, useMemo, useState } from 'react';
import { StatusBar, StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import { DarkTheme, DefaultTheme, NavigationContainer, type Theme as NavTheme } from '@react-navigation/native';
import { QueryClientProvider } from '@tanstack/react-query';
import { configureApi } from '../api/client';
import { createQueryClient } from '../api/queryClient';
import { stopChatHub } from '../api/signalr';
import { AuthProvider, registerLogoutCleanup } from '../auth/AuthProvider';
import { SheetBackground } from '../components/overlays/BottomSheet';
import { ToastProvider } from '../components/overlays/Toast';
import { wirePendingViewsFlush } from '../features/materials/api';
import { PushProvider, pushLogoutCleanup } from '../features/push/PushProvider';
import { wireOnlineManager } from '../hooks/useNetworkStatus';
import { deleteAllOffline } from '../services/offlineFiles';
import { AppVersionContext } from '../hooks/useAppVersion';
import { RoleProvider } from '../hooks/useRole';
import { I18nProvider } from '../i18n/I18nProvider';
import { createMmkvEtagStore } from '../store/etagStoreMmkv';
import { useAuth } from '../auth/AuthProvider';
import { useCmsConfig } from '../features/config/api';
import { useLanguage } from '../i18n/I18nProvider';
import { ThemeProvider, useTheme, type Role } from '../theme';
import { createLinking } from './linking';
import { RootNavigator } from './RootNavigator';

export interface AppRootProps {
  role: Role;
  /** The app's signed-in navigator, from `createRoleDrawer`. */
  drawer: React.ComponentType;
  /** Shown in Settings. Keep it equal to the Android versionName. */
  appVersion?: string;
}

/** P16: applies the CMS accent once signed in (the stored config shows at once on a cold start); none = the role's colours. */
function CmsThemeSync({ role }: { role: Role }) {
  const { state } = useAuth();
  const { language } = useLanguage();
  const { setAccentOverride } = useTheme();
  const signedIn = state.status === 'signedIn';
  const cms = useCmsConfig(role, language, { enabled: signedIn });
  const accent = signedIn ? cms.data?.theme?.accentColor : null;
  useEffect(() => {
    setAccentOverride(accent);
  }, [accent, setAccentOverride]);
  return null;
}

function ThemedNavigation({ role, drawer }: Pick<AppRootProps, 'role' | 'drawer'>) {
  const theme = useTheme();
  const navTheme = useMemo<NavTheme>(() => {
    const base = theme.isDark ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        primary: theme.colors.accent,
        background: theme.colors.bg,
        card: theme.colors.surface,
        text: theme.colors.text,
        border: theme.colors.border,
        notification: theme.colors.danger,
      },
    };
  }, [theme]);
  const linking = useMemo(() => createLinking(`skl-${role}`), [role]);
  return (
    <NavigationContainer theme={navTheme} linking={linking}>
      <StatusBar barStyle={theme.isDark ? 'light-content' : 'dark-content'} />
      <RootNavigator drawer={drawer} />
    </NavigationContainer>
  );
}

export function AppRoot({ role, drawer, appVersion = '' }: AppRootProps) {
  // One QueryClient for the app's lifetime: logout clears it (AuthProvider), never replaces it.
  const [queryClient] = useState(() => {
    configureApi({ etagStore: createMmkvEtagStore() });
    wireOnlineManager();
    const client = createQueryClient();
    // C18: views made offline are sent when back online; saved-offline files go with the user's data.
    wirePendingViewsFlush(client);
    registerLogoutCleanup(deleteAllOffline);
    // C20: the chat hub goes with the session.
    registerLogoutCleanup(stopChatHub);
    // C39: the push token, the shown notifications and the reminders too.
    registerLogoutCleanup(pushLogoutCleanup);
    return client;
  });
  return (
    <SafeAreaProvider>
      <GestureHandlerRootView style={styles.root}>
        <I18nProvider>
          <RoleProvider role={role}>
            <AppVersionContext.Provider value={appVersion}>
            <ThemeProvider role={role}>
              <QueryClientProvider client={queryClient}>
                <AuthProvider queryClient={queryClient}>
                  <PushProvider>
                  <ToastProvider>
                    <BottomSheetModalProvider>
                      <SheetBackground>
                        <CmsThemeSync role={role} />
                        <ThemedNavigation role={role} drawer={drawer} />
                      </SheetBackground>
                    </BottomSheetModalProvider>
                  </ToastProvider>
                  </PushProvider>
                </AuthProvider>
              </QueryClientProvider>
            </ThemeProvider>
            </AppVersionContext.Provider>
          </RoleProvider>
        </I18nProvider>
      </GestureHandlerRootView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
