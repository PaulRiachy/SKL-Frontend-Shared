// Theme context (ARCHITECTURE §8). Appearance is a device-only setting (Blueprint §2.7), stored in MMKV.
import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';
import { LanguageContext } from '../i18n/LanguageContext';
import { prefs } from '../store/mmkv';
import { roleThemes, type Role, type RoleColors } from './roleThemes';
import {
  layout,
  makeElevation,
  motion,
  palette,
  radius,
  space,
  type Appearance,
  type ElevationLevel,
  type ElevationStyle,
  type Palette,
} from './tokens';
import { typeStyles, type Script, type TypeStyles } from './typography';

export type AppearancePref = Appearance | 'system';
export type ThemeColors = Palette & RoleColors;
export type ColorToken = keyof ThemeColors;

export interface Theme {
  role: Role;
  mode: Appearance;
  isDark: boolean;
  colors: ThemeColors;
  space: typeof space;
  radius: typeof radius;
  elevation: Record<ElevationLevel, ElevationStyle>;
  motion: typeof motion;
  layout: typeof layout;
  /** Type styles for the active script, which follows the i18n language. */
  type: TypeStyles;
  script: Script;
}

export interface ThemeContextValue extends Theme {
  appearance: AppearancePref;
  setAppearance: (next: AppearancePref) => void;
}

export function buildTheme(role: Role, mode: Appearance, script: Script): Theme {
  return {
    role,
    mode,
    isDark: mode === 'dark',
    colors: { ...palette[mode], ...roleThemes[role][mode] },
    space,
    radius,
    elevation: makeElevation(mode),
    motion,
    layout,
    type: typeStyles[script],
    script,
  };
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export interface ThemeProviderProps {
  role: Role;
  /** Override for tests and the gallery; otherwise read from MMKV (default 'system'). */
  initialAppearance?: AppearancePref;
  /** Override for tests and the gallery. Default: the I18nProvider language's script (Latin without one). */
  script?: Script;
  children: React.ReactNode;
}

export function ThemeProvider({ role, initialAppearance, script, children }: ThemeProviderProps) {
  const systemScheme = useColorScheme();
  const [appearance, setAppearanceState] = useState<AppearancePref>(
    () => initialAppearance ?? prefs.get('appearance') ?? 'system',
  );

  const setAppearance = useCallback((next: AppearancePref) => {
    prefs.set('appearance', next);
    setAppearanceState(next);
  }, []);

  const mode: Appearance =
    appearance === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : appearance;
  const language = useContext(LanguageContext);
  const activeScript: Script = script ?? language?.script ?? 'latin';

  const value = useMemo<ThemeContextValue>(
    () => ({ ...buildTheme(role, mode, activeScript), appearance, setAppearance }),
    [role, mode, activeScript, appearance, setAppearance],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme() must be used inside <ThemeProvider>');
  }
  return ctx;
}
