import { i18n, initI18n } from '../../i18n';
import { stripBidi } from '../../i18n/isoLTR';
import {
  ATTENDANCE_STATUSES,
  attendanceLetterKey,
  formatMark,
  formatNumber,
  formatUSD,
  mentionFor,
  mentionKey,
} from '../format';

beforeAll(() => {
  initI18n('en');
});

describe('marks', () => {
  it('formats marks out of 20', () => {
    expect(formatMark(15.5, 'en')).toBe('15.5/20');
    expect(formatMark(18, 'en')).toBe('18/20');
    expect(formatMark(15.5, 'fr')).toBe('15,5/20');
    expect(formatMark(7.25, 'en', 10)).toBe('7.25/10');
  });

  it('isolates marks inside Arabic text and keeps Latin digits', () => {
    const ar = formatMark(15.5, 'ar');
    expect(ar.startsWith('\u2066')).toBe(true);
    expect(stripBidi(ar)).toBe('15.5/20');
  });

  it('rounds to two decimals', () => {
    expect(formatNumber(15.666, 'en')).toBe('15.67');
  });
});

describe('mentions', () => {
  it.each([
    [20, 'excellent'],
    [16, 'excellent'],
    [15.99, 'veryGood'],
    [14, 'veryGood'],
    [12, 'good'],
    [11.99, 'pass'],
    [10, 'pass'],
    [9.99, 'belowPass'],
    [0, 'belowPass'],
  ])('%p → %s', (avg, mention) => {
    expect(mentionFor(avg)).toBe(mention);
  });

  it('translates mentions', () => {
    expect(i18n.t(mentionKey('veryGood'), { lng: 'en' })).toBe('Very good');
    expect(i18n.t(mentionKey('veryGood'), { lng: 'fr' })).toBe('Très bien');
    expect(i18n.t(mentionKey('veryGood'), { lng: 'ar' })).toBe('جيد جدًا');
  });
});

describe('USD', () => {
  it('formats per language', () => {
    expect(formatUSD(1770, 'en')).toBe('$1,770');
    expect(formatUSD(1240.5, 'en')).toBe('$1,240.50');
    expect(formatUSD(1770, 'fr').replace(/\s/g, ' ')).toBe('1 770 $');
    expect(stripBidi(formatUSD(1770, 'ar'))).toBe('$1,770');
    expect(formatUSD(-25, 'en')).toBe('-$25');
    expect(formatUSD(1770, 'fr')).not.toMatch(/US/);
  });
});

describe('attendance letters', () => {
  const letters = (lng: string) => ATTENDANCE_STATUSES.map(s => i18n.t(attendanceLetterKey(s), { lng })).join('');
  it('matches the prototype letters', () => {
    expect(letters('en')).toBe('PLAE');
    expect(letters('fr')).toBe('PRAE');
    expect(letters('ar')).toBe('حمغب');
  });
});
