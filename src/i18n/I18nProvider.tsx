// I18n provider (ARCHITECTURE §5: SafeArea → GestureHandler → I18nProvider → ThemeProvider …).
// Exposes the active language to the theme (script) and to screens (useLanguage).
import React, { useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { I18nextProvider } from 'react-i18next';
import { currentLanguage, i18n, initI18n } from './index';
import { isLanguage, isRTLLanguage, scriptFor, type Language } from './languages';
import { LanguageContext, type LanguageContextValue } from './LanguageContext';
import { setLanguage as switchLanguage } from './rtl';

export { LanguageContext };
export type { LanguageContextValue };

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [language, setLang] = useState<Language>(() => {
    initI18n();
    return currentLanguage();
  });

  useEffect(() => {
    const onChange = (lng: string) => {
      if (isLanguage(lng)) {
        setLang(lng);
      }
    };
    i18n.on('languageChanged', onChange);
    return () => i18n.off('languageChanged', onChange);
  }, []);

  const setLanguage = useCallback((lang: Language) => switchLanguage(lang), []);

  const value = useMemo<LanguageContextValue>(
    () => ({ language, script: scriptFor(language), isRTL: isRTLLanguage(language), setLanguage }),
    [language, setLanguage],
  );

  return (
    <I18nextProvider i18n={i18n}>
      <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
    </I18nextProvider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage() must be used inside <I18nProvider>');
  }
  return ctx;
}
