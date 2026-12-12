// C21: number ranges inside Arabic server text keep their order.
import { isoLTR, isoRanges } from '../isoLTR';

it('isolates year and hour ranges, nothing else', () => {
  expect(isoRanges('الاثنين–الجمعة 07:30–14:30')).toBe(`الاثنين–الجمعة ${isoLTR('07:30–14:30')}`);
  expect(isoRanges('2026–2027')).toBe(isoLTR('2026–2027'));
  expect(isoRanges('باص 7 · ساسين – بدارو')).toBe('باص 7 · ساسين – بدارو');
});
