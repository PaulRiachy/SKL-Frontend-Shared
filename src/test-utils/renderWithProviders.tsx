// Jest only (C09): render a component inside the app's providers, with React Native Testing Library v14.
// SafeArea → I18n → Role → Theme → QueryClient (→ NavigationContainer). Pair with `setupMockBackend()` /
// `signInAs()` from mocks/__testutils__/mockApi.tsx when the component calls hooks.
//
//   await renderWithProviders(<StatusBadge status="late" />, { language: 'ar', appearance: 'dark' });
//   expect(screen.getByText('متأخر')).toBeOnTheScreen();
//
// RNTL v14 is async: always `await` render, fireEvent and userEvent. Not part of any app bundle.
import React from 'react';
import { I18nManager } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import { render, type RenderResult } from '@testing-library/react-native';
import { RoleProvider } from '../hooks/useRole';
import { initI18n } from '../i18n';
import { I18nProvider } from '../i18n/I18nProvider';
import { isRTLLanguage, type Language } from '../i18n/languages';
import { newTestQueryClient } from '../mocks/__testutils__/mockApi';
import { prefs } from '../store/mmkv';
import { ThemeProvider, type AppearancePref, type Role } from '../theme';

export interface RenderWithProvidersOptions {
  role?: Role;
  language?: Language;
  /** Default 'light' (never 'system', so tests don't depend on the host). */
  appearance?: AppearancePref;
  /** Layout direction (`I18nManager.isRTL`). Default: RTL for Arabic. Reset after each test (jest.setupAfterEnv.js). */
  rtl?: boolean;
  queryClient?: QueryClient;
  /** Wrap in a NavigationContainer, for components that use navigation hooks. */
  navigation?: boolean;
}

export type RenderWithProvidersResult = RenderResult & { queryClient: QueryClient };

export function setRTLForTests(rtl: boolean): void {
  Object.defineProperty(I18nManager, 'isRTL', { value: rtl, configurable: true });
}

export function createProviders({
  role = 'student',
  appearance = 'light',
  queryClient,
  navigation = false,
}: Omit<RenderWithProvidersOptions, 'language' | 'rtl'> & { queryClient: QueryClient }) {
  return function TestProviders({ children }: { children: React.ReactNode }) {
    const content = navigation ? <NavigationContainer>{children}</NavigationContainer> : children;
    return (
      <SafeAreaProvider>
        <I18nProvider>
          <RoleProvider role={role}>
            <ThemeProvider role={role} initialAppearance={appearance}>
              <QueryClientProvider client={queryClient}>{content}</QueryClientProvider>
            </ThemeProvider>
          </RoleProvider>
        </I18nProvider>
      </SafeAreaProvider>
    );
  };
}

export async function renderWithProviders(
  ui: React.ReactElement,
  options: RenderWithProvidersOptions = {},
): Promise<RenderWithProvidersResult> {
  const language = options.language ?? 'en';
  // I18nProvider resolves the language from the MMKV override: set both (every call sets it, so no leak).
  prefs.set('language', language);
  initI18n(language);
  setRTLForTests(options.rtl ?? isRTLLanguage(language));
  const queryClient = options.queryClient ?? newTestQueryClient();
  const result = await render(ui, { wrapper: createProviders({ ...options, queryClient }) });
  return { ...result, queryClient };
}
