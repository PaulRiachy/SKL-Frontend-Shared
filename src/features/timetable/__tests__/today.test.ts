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
