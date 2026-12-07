// Public entry of @skl/shared. Apps import from '@skl/shared/<path>' (or '@skl/shared/index').
export * from './theme';
export { Text, MAX_FONT_SCALE } from './components/primitives/Text';
export type { TextProps } from './components/primitives/Text';
export { Icon } from './components/primitives/Icon';
export type { IconProps, IconName } from './components/primitives/Icon';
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
export { mockClock, MOCK_NOW_ISO } from './mocks/clock';
// Temporary (C04), removed in C08.
export { ThemeGallery } from './dev/ThemeGallery';
