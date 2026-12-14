// The Hermes stand-in for Intl.PluralRules gives the same categories as Node's, and i18next uses it when there is none.
import i18next from 'i18next';
import ar from '../ar.json';
import { AppPluralRules, installPluralRules } from '../pluralRules';

it.each(['en', 'ar', 'fr'])('%s: same category as Intl.PluralRules', lang => {
  const real = new Intl.PluralRules(lang);
  const ours = new AppPluralRules(lang);
  for (const n of [...Array(250).keys(), 1000, 1002, 1103, 1.5, 2.5, -1, -3]) {
    expect([n, ours.select(n)]).toEqual([n, real.select(n)]);
  }
});

it('without Intl.PluralRules (Hermes) Arabic still gets its few and two forms', () => {
  const original = Intl.PluralRules;
  try {
    (Intl as { PluralRules?: unknown }).PluralRules = undefined;
    installPluralRules();
    expect(Intl.PluralRules).toBe(AppPluralRules);
    const i18n = i18next.createInstance();
    i18n.init({ resources: { ar: { translation: ar } }, lng: 'ar', initAsync: false });
    expect(i18n.t('agenda.sign.periods', { count: 7 })).toBe('7 حصص');
    expect(i18n.t('agenda.sign.periods', { count: 2 })).toBe('حصتان');
    expect(i18n.t('agenda.sign.periods', { count: 11 })).toBe('11 حصة');
  } finally {
    (Intl as { PluralRules?: unknown }).PluralRules = original;
  }
});

it('every Arabic plural has all six forms (a missing one would show in English)', () => {
  const missing: string[] = [];
  const walk = (node: object, path: string) => {
    for (const [key, value] of Object.entries(node)) {
      if (typeof value === 'object') {
        walk(value, `${path}${key}.`);
      } else if (key.endsWith('_other')) {
        const base = key.slice(0, -'_other'.length);
        for (const form of ['zero', 'one', 'two', 'few', 'many']) {
          if (!(`${base}_${form}` in node)) {
            missing.push(`${path}${base}_${form}`);
          }
        }
      }
    }
  };
  walk(ar, '');
  expect(missing).toEqual([]);
});
