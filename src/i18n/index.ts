// i18next setup (ARCHITECTURE §9). Resources are bundled, so init is synchronous and the first render
// already has the right language. Language = MMKV override → device language → English.
import i18next, { type i18n as I18n } from 'i18next';
import { initReactI18next } from 'react-i18next';
import { I18nManager } from 'react-native';
import { prefs } from '../store/mmkv';
import ar from './ar.json';
import en from './en.json';
import fr from './fr.json';
import { DEFAULT_LANGUAGE, isLanguage, languageFromLocale, type Language } from './languages';
import { installPluralRules } from './pluralRules';

export * from './languages';
export { isoLTR, stripBidi, LRI, PDI } from './isoLTR';

export const resources = {
  en: { translation: en },
  ar: { translation: ar },
  fr: { translation: fr },
} as const;

/** The device locale: Android's I18nManager constant first, then Hermes Intl. */
export function deviceLocale(): string | undefined {
  try {
    const native = I18nManager.getConstants().localeIdentifier;
    if (native) {
      return native;
    }
  } catch {
    // Older runtimes have no getConstants(): fall through to Intl.
  }
  try {
    return Intl.DateTimeFormat().resolvedOptions().locale;
  } catch {
    return undefined;
  }
}

/** MMKV override → device language (if supported) → English. */
export function resolveLanguage(): Language {
  const saved = prefs.get('language');
  if (isLanguage(saved)) {
    return saved;
  }
  return languageFromLocale(deviceLocale()) ?? DEFAULT_LANGUAGE;
}

export const i18n: I18n = i18next.createInstance();

/** Idempotent. Call once before AppRegistry.registerComponent (and in tests). */
export function initI18n(lang: Language = resolveLanguage()): I18n {
  if (i18n.isInitialized) {
    if (i18n.language !== lang) {
      i18n.changeLanguage(lang);
    }
    return i18n;
  }
  installPluralRules();
  i18n.use(initReactI18next).init({
    resources,
    lng: lang,
    fallbackLng: DEFAULT_LANGUAGE,
    supportedLngs: ['en', 'ar', 'fr'],
    initAsync: false,
    interpolation: { escapeValue: false }, // React escapes already.
    react: { bindI18nStore: 'added' }, // Texts from the CMS (cmsOverlay.ts) reach mounted screens.
  });
  return i18n;
}

/** The active language, or the resolved one before init. */
export function currentLanguage(): Language {
  return isLanguage(i18n.language) ? i18n.language : resolveLanguage();
}
