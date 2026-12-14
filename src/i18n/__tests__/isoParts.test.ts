import { isoParts, stripBidi } from '../isoLTR';

it('isolates each part of a joined label, and leaves a single one alone', () => {
  const label = 'Arabic · نص «الأرز»';
  expect(isoParts(label)).toBe('\u2068Arabic\u2069 · \u2068نص «الأرز»\u2069');
  expect(stripBidi(isoParts(label))).toBe(label);
  expect(isoParts('Mathematics')).toBe('Mathematics');
  expect(isoParts('Mathematics', true)).toBe('Mathematics');
});

it('the Arabic app: the line itself runs right to left', () => {
  expect(isoParts('A · B', true)).toBe('\u200f\u2068A\u2069 · \u2068B\u2069');
  expect(stripBidi(isoParts('A · B', true))).toBe('A · B');
});
