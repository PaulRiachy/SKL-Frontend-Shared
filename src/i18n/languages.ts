// Language facts (ARCHITECTURE §9). Pure: no i18next import, so theme and utils can use it.
import type { Script } from '../theme/typography';

export const LANGUAGES = ['en', 'ar', 'fr'] as const;
export type Language = (typeof LANGUAGES)[number];
export const DEFAULT_LANGUAGE: Language = 'en';

export function isLanguage(value: unknown): value is Language {
  return typeof value === 'string' && (LANGUAGES as readonly string[]).includes(value);
}

export function isRTLLanguage(lang: Language): boolean {
  return lang === 'ar';
}

/** Arabic uses IBM Plex Sans Arabic, one size step larger (Blueprint §2.3). */
export function scriptFor(lang: Language): Script {
  return lang === 'ar' ? 'arabic' : 'latin';
}

/** Maps a device locale such as 'ar-LB', 'fr_FR' or 'en' to a supported language. */
export function languageFromLocale(locale: string | undefined | null): Language | undefined {
  const base = locale?.toLowerCase().split(/[-_]/)[0];
  return isLanguage(base) ? base : undefined;
}
