// "Now" / "Rest of today" split (spec #04).
import type { TimetableLesson } from '../../../api/types/timetable';
import { splitToday } from '../today';

const lesson = (period: number, start: string, end: string): TimetableLesson => ({
  type: 'period',
  period,
  start,
  end,
  subject: `S${period}`,
  code: `S${period}`,
  teacher: null,
  className: null,
  room: null,
  online: null,
  joinUrl: null,
});

const DAY = [lesson(1, '07:50', '08:40'), lesson(2, '08:40', '09:30'), lesson(3, '09:30', '10:20'), lesson(4, '10:40', '11:30')];

describe('splitToday', () => {
  it('during a period: now + the rest', () => {
    const s = splitToday(DAY, '08:45');
    expect(s.now?.period).toBe(2);
    expect(s.next).toBeNull();
    expect(s.rest.map(l => l.period)).toEqual([3, 4]);
  });

  it('a period starts exactly at its start and ends before its end', () => {
    expect(splitToday(DAY, '09:30').now?.period).toBe(3);
  });

  it('in a break: next + the rest after it', () => {
    const s = splitToday(DAY, '10:25');
    expect(s.now).toBeNull();
    expect(s.next?.period).toBe(4);
    expect(s.rest).toEqual([]);
  });

  it('before school: next is the first period', () => {
    expect(splitToday(DAY, '07:00').next?.period).toBe(1);
  });

  it('after school: nothing left, but the day had lessons', () => {
    expect(splitToday(DAY, '15:00')).toEqual({ now: null, next: null, rest: [], hasLessons: true });
  });

  it('a day off', () => {
    expect(splitToday([], '09:00').hasLessons).toBe(false);
  });
});

describe('C14 helpers', () => {
  const { lessonStatusAt, schoolWeekStart } = require('../today') as typeof import('../today');
  it('lessonStatusAt: past, now (start inclusive, end exclusive), upcoming', () => {
    const l = { start: '08:40', end: '09:30' };
    expect(lessonStatusAt(l, '08:39')).toBe('upcoming');
    expect(lessonStatusAt(l, '08:40')).toBe('now');
    expect(lessonStatusAt(l, '09:29')).toBe('now');
    expect(lessonStatusAt(l, '09:30')).toBe('past');
  });
  it('schoolWeekStart: this Monday on school days, next Monday at the weekend', () => {
    expect(schoolWeekStart('2026-11-16')).toBe('2026-11-16');
    expect(schoolWeekStart('2026-11-20')).toBe('2026-11-16');
    expect(schoolWeekStart('2026-11-21')).toBe('2026-11-23');
    expect(schoolWeekStart('2026-11-22')).toBe('2026-11-23');
  });
});
