import { I18nManager } from 'react-native';
import RNRestart from 'react-native-restart';
import { prefs } from '../../store/mmkv';
import { i18n, initI18n, languageFromLocale, resolveLanguage } from '../index';
import { isoLTR, stripBidi } from '../isoLTR';
import { applyDirectionOnBoot, setLanguage } from '../rtl';

const setRTL = (v: boolean) => Object.defineProperty(I18nManager, 'isRTL', { value: v, configurable: true });

let forceRTL: jest.SpyInstance;
let allowRTL: jest.SpyInstance;

beforeEach(() => {
  prefs.remove('language');
  prefs.remove('directionFixFor');
  setRTL(false);
  initI18n('en');
  forceRTL = jest.spyOn(I18nManager, 'forceRTL').mockImplementation(() => {});
  allowRTL = jest.spyOn(I18nManager, 'allowRTL').mockImplementation(() => {});
  (RNRestart.restart as jest.Mock).mockClear();
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('resolveLanguage', () => {
  it('prefers the saved override', () => {
    prefs.set('language', 'fr');
    expect(resolveLanguage()).toBe('fr');
  });

  it('maps device locales and falls back to English', () => {
    expect(languageFromLocale('ar_LB')).toBe('ar');
    expect(languageFromLocale('fr-FR')).toBe('fr');
    expect(languageFromLocale('de-DE')).toBeUndefined();
    expect(languageFromLocale(undefined)).toBeUndefined();
    expect(['en', 'ar', 'fr']).toContain(resolveLanguage());
  });
});

describe('setLanguage', () => {
  it('switching to Arabic saves it, forces RTL and restarts', async () => {
    const res = await setLanguage('ar');
    expect(prefs.get('language')).toBe('ar');
    expect(i18n.language).toBe('ar');
    expect(allowRTL).toHaveBeenCalledWith(true);
    expect(forceRTL).toHaveBeenCalledWith(true);
    expect(RNRestart.restart).toHaveBeenCalledTimes(1);
    expect(res.restarting).toBe(true);
  });

  it('switching from Arabic back to English forces LTR and restarts', async () => {
    setRTL(true);
    await setLanguage('en');
    expect(forceRTL).toHaveBeenCalledWith(false);
    expect(RNRestart.restart).toHaveBeenCalledTimes(1);
  });

  it('English ↔ French switches in place, without a restart', async () => {
    const res = await setLanguage('fr');
    expect(i18n.t('common.cancel')).toBe('Annuler');
    expect(RNRestart.restart).not.toHaveBeenCalled();
    expect(res.restarting).toBe(false);
  });
});

describe('applyDirectionOnBoot', () => {
  it('does nothing when the direction already matches', () => {
    applyDirectionOnBoot('en');
    expect(RNRestart.restart).not.toHaveBeenCalled();
  });

  it('restarts once on a mismatch, then stops (loop guard)', () => {
    applyDirectionOnBoot('ar');
    expect(RNRestart.restart).toHaveBeenCalledTimes(1);
    applyDirectionOnBoot('ar'); // the flag did not stick: render as is
    expect(RNRestart.restart).toHaveBeenCalledTimes(1);
  });

  it('survives a restart: the saved language is used at boot', async () => {
    await setLanguage('ar');
    setRTL(true); // what the next launch looks like
    (RNRestart.restart as jest.Mock).mockClear();
    initI18n();
    expect(i18n.language).toBe('ar');
    applyDirectionOnBoot();
    expect(RNRestart.restart).not.toHaveBeenCalled();
  });
});

describe('isoLTR', () => {
  it('wraps fragments in LRI…PDI', () => {
    expect(isoLTR('ARZ-S-1041')).toBe('\u2066ARZ-S-1041\u2069');
    expect(stripBidi(isoLTR(15.5))).toBe('15.5');
  });
});
