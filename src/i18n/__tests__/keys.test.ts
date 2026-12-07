import ar from '../ar.json';
import en from '../en.json';
import fr from '../fr.json';

function keys(obj: object, prefix = ''): string[] {
  return Object.entries(obj).flatMap(([k, v]) =>
    v && typeof v === 'object' ? keys(v, `${prefix}${k}.`) : [`${prefix}${k}`],
  );
}

describe('translation files', () => {
  const enKeys = keys(en).sort();

  it.each([
    ['ar', ar],
    ['fr', fr],
  ])('%s has exactly the English keys', (_lang, res) => {
    expect(keys(res).sort()).toEqual(enKeys);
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
