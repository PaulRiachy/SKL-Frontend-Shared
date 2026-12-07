// The active language, as React context. Kept apart from I18nProvider so the theme can read it
// without importing i18next.
import { createContext } from 'react';
import type { Script } from '../theme/typography';
import type { Language } from './languages';

export interface SetLanguageResult {
  /** True when the app is restarting to flip the layout. */
  restarting: boolean;
}

export interface LanguageContextValue {
  language: Language;
  script: Script;
  isRTL: boolean;
  setLanguage: (lang: Language) => Promise<SetLanguageResult>;
}

export const LanguageContext = createContext<LanguageContextValue | null>(null);
