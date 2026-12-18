// C14: month helpers for #07 Calendar.
import type { CalendarItem } from '../../../api/types/calendar';
import { addMonths, inMonth, listFor, monthGrid, monthOf, monthRange, typesByDate } from '../month';

const items: CalendarItem[] = [
  { date: '2026-11-03', type: 'event', title: 'A', start: null, end: null, homeworkId: null, bookingId: null, studentId: null, studentFirstName: null },
  { date: '2026-11-18', type: 'deadline', title: 'B', start: null, end: null, homeworkId: null, bookingId: null, studentId: null, studentFirstName: null },
  { date: '2026-11-18', type: 'meeting', title: 'C', start: null, end: null, homeworkId: null, bookingId: null, studentId: null, studentFirstName: null },
  { date: '2026-11-18', type: 'deadline', title: 'D', start: null, end: null, homeworkId: null, bookingId: null, studentId: null, studentFirstName: null },
  { date: '2026-11-26', type: 'exam', title: 'E', start: null, end: null, homeworkId: null, bookingId: null, studentId: null, studentFirstName: null },
];

describe('month helpers', () => {
  it('monthRange / addMonths / monthOf', () => {
    expect(monthRange('2026-11')).toEqual({ from: '2026-11-01', to: '2026-11-30' });
    expect(monthRange('2028-02')).toEqual({ from: '2028-02-01', to: '2028-02-29' });
    expect(addMonths('2026-12', 1)).toBe('2027-01');
    expect(addMonths('2026-01', -1)).toBe('2025-12');
    expect(monthOf('2026-11-16')).toBe('2026-11');
  });

  it('monthGrid: Monday first, Nov 2026 starts on a Sunday (6 blanks, as the prototype)', () => {
    const rows = monthGrid('2026-11');
    expect(rows[0]).toEqual([null, null, null, null, null, null, '2026-11-01']);
    expect(rows.every(r => r.length === 7)).toBe(true);
    expect(rows.flat().filter(Boolean)).toHaveLength(30);
    expect(rows[rows.length - 1]).toEqual(['2026-11-30', null, null, null, null, null, null]);
  });

  it('typesByDate: the type of every item, in order', () => {
    expect(typesByDate(items)['2026-11-18']).toEqual(['deadline', 'meeting', 'deadline']);
    expect(typesByDate(items)['2026-11-01']).toBeUndefined();
  });

  it('listFor: day, upcoming from today, future and past months', () => {
    expect(listFor(items, '2026-11', '2026-11-16', '2026-11-18')).toMatchObject({ mode: 'day' });
    expect(listFor(items, '2026-11', '2026-11-16', '2026-11-18').items.map(i => i.title)).toEqual(['B', 'C', 'D']);
    const up = listFor(items, '2026-11', '2026-11-16', null);
    expect(up.mode).toBe('upcoming');
    expect(up.items.map(i => i.title)).toEqual(['B', 'C', 'D', 'E']);
    expect(listFor(items, '2026-12', '2026-11-16', null)).toMatchObject({ mode: 'upcoming' });
    expect(listFor(items, '2026-11', '2026-12-16', null)).toMatchObject({ mode: 'month', items: { length: 5 } });
  });
});

describe('multi-day items (C41)', () => {
  const trip = { date: '2026-12-03', endDate: '2026-12-05', type: 'event', title: 'Trip' } as const;
  it('marks each day, lists on a middle day, and counts for the month before', () => {
    expect(Object.keys(typesByDate([trip])).sort()).toEqual(['2026-12-03', '2026-12-04', '2026-12-05']);
    expect(listFor([trip], '2026-12', '2026-12-01', '2026-12-04').items).toHaveLength(1);
    expect(inMonth({ date: '2026-11-30', endDate: '2026-12-02' }, '2026-12')).toBe(true);
    expect(inMonth(trip, '2027-01')).toBe(false);
  });
  it('keeps an ongoing trip in "upcoming"', () => {
    expect(listFor([trip], '2026-12', '2026-12-04', null).items).toHaveLength(1);
  });
});
