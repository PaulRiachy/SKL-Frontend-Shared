import { isoParts, stripBidi } from '../isoLTR';

it('isolates each part of a joined label, and leaves a single one alone', () => {
  const label = 'Arabic · نص «الأرز»';
  expect(isoParts(label)).toBe('\u2068Arabic\u2069 · \u2068نص «الأرز»\u2069');
  expect(stripBidi(isoParts(label))).toBe(label);
  expect(isoParts('Mathematics')).toBe('Mathematics');
});
