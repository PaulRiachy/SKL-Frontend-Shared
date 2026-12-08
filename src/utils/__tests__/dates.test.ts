import {
  agoOf,
  addSchoolDays,
  beirutDay,
  formatDay,
  formatTime,
  formatTimeRange,
  isToday,
  relativeDay,
  toInstant,
  weekOf,
  weekdayIndex,
} from '../dates';

const NOW = new Date('2026-11-16T07:41:00Z'); // Mon 16 Nov 2026, 09:41 Beirut (UTC+2)

describe('Beirut conversion', () => {
  it('shows UTC instants in Beirut time', () => {
    expect(formatTime('2026-11-16T07:41:00Z')).toBe('09:41');
    expect(formatTime('2026-07-01T07:41:00Z')).toBe('10:41'); // summer, UTC+3
  });

  it('follows the DST changes (last Sunday of March and October)', () => {
    expect(formatTime('2026-03-28T21:30:00Z')).toBe('23:30'); // before the midnight switch, UTC+2
    expect(formatTime('2026-03-29T06:00:00Z')).toBe('09:00'); // after, UTC+3
    expect(formatTime('2026-10-25T06:00:00Z')).toBe('08:00'); // back to UTC+2
  });

  it('puts a late-evening UTC instant on the next Beirut day', () => {
    expect(beirutDay('2026-11-16T22:30:00Z')).toBe('2026-11-17');
  });

  it('keeps school dates and bell times as they are', () => {
    expect(beirutDay('2026-11-16')).toBe('2026-11-16');
    expect(formatTime('08:05')).toBe('08:05');
    expect(formatTime('08:05:00')).toBe('08:05');
    expect(formatDay('2026-11-16', 'en', 'medium')).toBe('Mon 16 Nov');
  });

  it('isolates time ranges in Arabic so they do not reverse', () => {
    expect(formatTimeRange('08:05', '08:55', 'en')).toBe('08:05 – 08:55');
    expect(formatTimeRange('08:05', '08:55', 'ar')).toBe('⁦08:05 – 08:55⁩');
  });

  it('rejects invalid input', () => {
    expect(() => toInstant('not a date')).toThrow(RangeError);
  });
});

describe('formatDay', () => {
  it('formats in English and French', () => {
    expect(formatDay(NOW, 'en', 'long')).toBe('Monday 16 November 2026');
    expect(formatDay(NOW, 'fr', 'long')).toBe('lundi 16 novembre 2026');
    expect(formatDay(NOW, 'fr', 'short')).toBe('16 nov.');
  });

  it('uses Levantine month names and Latin digits in Arabic', () => {
    expect(formatDay(NOW, 'ar', 'dayMonth')).toBe('16 تشرين الثاني');
    expect(formatDay('2027-01-05', 'ar', 'dayMonth')).toBe('5 كانون الثاني');
    expect(formatDay('2027-02-05', 'ar', 'dayMonth')).toBe('5 شباط');
    expect(formatDay(NOW, 'ar', 'short')).toBe('16 تشرين الثاني');
    expect(formatDay(NOW, 'ar', 'monthYear')).toBe('تشرين الثاني 2026');
    expect(formatDay(NOW, 'ar', 'long')).not.toMatch(/نوفمبر/);
  });
});

describe('today and relative days', () => {
  it('compares Beirut days, not UTC days', () => {
    expect(isToday('2026-11-16T21:59:00Z', NOW)).toBe(true); // 23:59 Beirut
    expect(isToday('2026-11-16T22:00:00Z', NOW)).toBe(false); // 00:00 next day
    expect(isToday('2026-11-16', NOW)).toBe(true);
    expect(isToday('2026-11-15', NOW)).toBe(false);
  });

  it('names yesterday, today and tomorrow', () => {
    expect(relativeDay('2026-11-15', NOW)).toBe('yesterday');
    expect(relativeDay('2026-11-16', NOW)).toBe('today');
    expect(relativeDay('2026-11-17', NOW)).toBe('tomorrow');
    expect(relativeDay('2026-11-20', NOW)).toBeUndefined();
  });
});

describe('weeks', () => {
  it('starts weeks on Monday', () => {
    expect(weekOf(NOW)).toEqual({
      start: '2026-11-16',
      end: '2026-11-22',
      days: ['2026-11-16', '2026-11-17', '2026-11-18', '2026-11-19', '2026-11-20', '2026-11-21', '2026-11-22'],
    });
  });

  it('puts Sunday in the week that started the Monday before', () => {
    expect(weekOf('2026-11-22').start).toBe('2026-11-16');
    expect(weekOf('2026-11-22T22:30:00Z').start).toBe('2026-11-23'); // already Monday in Beirut
  });

  it('crosses month and year ends', () => {
    expect(weekOf('2027-01-01').start).toBe('2026-12-28');
    expect(addSchoolDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(weekdayIndex('2026-11-16')).toBe(0);
    expect(weekdayIndex('2026-11-22')).toBe(6);
  });
});

describe('agoOf (C13 feeds)', () => {
  const now = new Date('2026-11-16T07:41:00Z'); // Mon 16 Nov, 09:41 Beirut
  it('just now, minutes and hours on the same Beirut day', () => {
    expect(agoOf('2026-11-16T07:40:30Z', now)).toEqual({ unit: 'justNow' });
    expect(agoOf('2026-11-16T07:21:00Z', now)).toEqual({ unit: 'minutes', count: 20 });
    expect(agoOf('2026-11-16T04:41:00Z', now)).toEqual({ unit: 'hours', count: 3 });
  });
  it('yesterday, then the day', () => {
    expect(agoOf('2026-11-15T09:00:00Z', now)).toEqual({ unit: 'yesterday' });
    expect(agoOf('2026-11-12T13:00:00Z', now)).toEqual({ unit: 'date', date: '2026-11-12' });
  });
  it('a future instant (clock skew) is just now', () => {
    expect(agoOf('2026-11-16T08:00:00Z', now)).toEqual({ unit: 'justNow' });
  });
});
