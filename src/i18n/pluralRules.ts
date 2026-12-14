// Plural categories for our three languages. Hermes has no Intl.PluralRules, and without it i18next quietly uses
// "one / other" for every language, so on a device Arabic never reached its zero, two, few and many forms ("7 حصة"
// for "7 حصص", found in C25). Jest runs on Node, which has Intl.PluralRules: the tests compare the two.
// Cardinals only (the app has no ordinal strings).

const integer = (n: number) => Number.isInteger(n);

const RULES: Record<string, { categories: Intl.LDMLPluralRule[]; select: (n: number) => Intl.LDMLPluralRule }> = {
  en: { categories: ['one', 'other'], select: n => (Math.abs(n) === 1 ? 'one' : 'other') },
  // 0 and 1.5 are singular in French.
  fr: { categories: ['one', 'other'], select: n => (Math.abs(n) < 2 ? 'one' : 'other') },
  ar: {
    categories: ['zero', 'one', 'two', 'few', 'many', 'other'],
    select: n => {
      if (!integer(n)) {
        return 'other';
      }
      const abs = Math.abs(n);
      if (abs <= 2) {
        return (['zero', 'one', 'two'] as const)[abs];
      }
      const rest = abs % 100;
      return rest >= 3 && rest <= 10 ? 'few' : rest >= 11 ? 'many' : 'other';
    },
  },
};

/** The part of Intl.PluralRules that i18next uses. */
export class AppPluralRules {
  private readonly locale: string;

  constructor(locale: string | string[] = 'en') {
    const base = (Array.isArray(locale) ? locale[0] : locale).split('-')[0];
    this.locale = RULES[base] ? base : 'en';
  }

  select(n: number): Intl.LDMLPluralRule {
    return RULES[this.locale].select(n);
  }

  resolvedOptions() {
    return { locale: this.locale, pluralCategories: RULES[this.locale].categories };
  }
}

/** Call before i18next's init. Does nothing where the engine has its own. */
export function installPluralRules(): void {
  const intl = Intl as { PluralRules?: unknown };
  if (typeof intl.PluralRules !== 'function') {
    intl.PluralRules = AppPluralRules;
  }
}
