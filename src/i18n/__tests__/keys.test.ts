import ar from '../ar.json';
import en from '../en.json';
import fr from '../fr.json';

function keys(obj: object, prefix = ''): string[] {
  return Object.entries(obj).flatMap(([k, v]) =>
    v && typeof v === 'object' ? keys(v, `${prefix}${k}.`) : [`${prefix}${k}`],
  );
}

/** Plural forms differ per language (Arabic has zero/one/two/few/many/other): compare the base key. */
const PLURAL = /_(zero|one|two|few|many|other)$/;

function baseKeys(obj: object): string[] {
  return [...new Set(keys(obj).map(k => k.replace(PLURAL, '')))].sort();
}

describe('translation files', () => {
  const enKeys = keys(en).sort();

  it.each([
    ['ar', ar],
    ['fr', fr],
  ])('%s has exactly the English keys (plural forms compared by base key)', (_lang, res) => {
    expect(baseKeys(res)).toEqual(baseKeys(en));
  });

  it('every plural key has an _other form in each language', () => {
    [en, ar, fr].forEach(res => {
      const all = keys(res);
      all.filter(k => PLURAL.test(k)).forEach(k => expect(all).toContain(k.replace(PLURAL, '_other')));
    });
  });

  it('has an errors.* entry for every common spec error code', () => {
    const codes = [
      'NOT_LINKED',
      'CLASS_NOT_ASSIGNED',
      'TERM_LOCKED',
      'REPORT_CARD_LOCKED',
      'ALREADY_SUBMITTED',
      'SLOT_TAKEN_OR_CLASH',
      'EXCUSE_ALREADY_REVIEWED',
      'FIELD_MANAGED_BY_SCHOOL',
      // C31 gradebook (ADR-039)
      'ASSESSMENT_TITLE_EXISTS',
      'ASSESSMENT_WEIGHT_BUDGET_EXCEEDED',
      'MAX_BELOW_SCORE',
      'NOT_A_DRAFT',
      'SCORE_OUT_OF_RANGE',
      'SCORE_CONFLICT',
      'ASSESSMENT_NO_SCORES',
      'ASSESSMENT_ACTIVE_TERM_REQUIRED',
      'HOMEWORK_HAS_SUBMISSIONS',
      'ATTENDANCE_NON_SCHOOL_DAY',
      'ATTENDANCE_ROSTER_MISMATCH',
    ];
    codes.forEach(code => expect(enKeys).toContain(`errors.${code}`));
  });

  it('has no empty strings', () => {
    [en, ar, fr].forEach(res => {
      const flat = JSON.stringify(res);
      expect(flat).not.toMatch(/:""/);
    });
  });
});
