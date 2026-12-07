// Language switch and layout direction (Blueprint §2.6, ARCHITECTURE §9).
// Android applies I18nManager.forceRTL only on the next launch, so a direction change restarts the app.
import { I18nManager } from 'react-native';
import RNRestart from 'react-native-restart';
import { prefs } from '../store/mmkv';
import { i18n, resolveLanguage } from './index';
import { isRTLLanguage, type Language } from './languages';
import type { SetLanguageResult } from './LanguageContext';

export { isoLTR } from './isoLTR';

/** Sets the native direction flags for a language. Returns true when a restart is needed to apply them. */
function applyDirection(lang: Language): boolean {
  const rtl = isRTLLanguage(lang);
  // allowRTL(false) also stops an Arabic *device* from flipping the English or French app.
  I18nManager.allowRTL(rtl);
  I18nManager.forceRTL(rtl);
  return I18nManager.isRTL !== rtl;
}

/**
 * Saves the language (device-only, MMKV), switches i18next and, when the direction changes
 * (to or from Arabic), restarts the app. en ↔ fr switches in place.
 */
export async function setLanguage(lang: Language): Promise<SetLanguageResult> {
  prefs.set('language', lang);
  await i18n.changeLanguage(lang);
  if (applyDirection(lang)) {
    prefs.set('directionFixFor', lang);
    RNRestart.restart();
    return { restarting: true };
  }
  return { restarting: false };
}

/**
 * Call once at boot, before the first render. First launch on an Arabic device (or a direction the
 * OS reset) needs one restart. The MMKV guard stops a restart loop if the flag does not stick.
 */
export function applyDirectionOnBoot(lang: Language = resolveLanguage()): void {
  const needsRestart = applyDirection(lang);
  if (!needsRestart) {
    prefs.remove('directionFixFor');
    return;
  }
  if (prefs.get('directionFixFor') === lang) {
    return; // Already tried once for this language: render as is rather than loop.
  }
  prefs.set('directionFixFor', lang);
  RNRestart.restart();
}
