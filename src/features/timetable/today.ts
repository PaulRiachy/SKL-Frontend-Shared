// "Now" and "Rest of today" (spec #04: from the timetable query; "Now" computed in Asia/Beirut, the
// spec's allowed exception to "never compute on the phone"). Bell times are compared as 'HH:mm' strings.
import type { TimetableLesson, TimetableWeek } from '../../api/types/timetable';
import { addSchoolDays, formatTime, weekdayIndex, weekOf, type SchoolDate } from '../../utils/dates';

export interface TodaySplit {
  /** The lesson running at `now`, if any. */
  now: TimetableLesson | null;
  /** The next lesson today when none is running (before school, during a break). */
  next: TimetableLesson | null;
  /** Lessons after the current (or next) one. */
  rest: TimetableLesson[];
  /** True when today has lessons at all. */
  hasLessons: boolean;
}

export function lessonsOn(week: TimetableWeek | undefined, date: SchoolDate): TimetableLesson[] {
  const day = week?.days.find(d => d.date === date);
  return (day?.periods ?? []).filter((p): p is TimetableLesson => p.type === 'period');
}

/** `nowHHmm` is the Beirut wall time ('09:41'); `formatTime(now)` gives it. */
export function splitToday(lessons: TimetableLesson[], nowHHmm: string): TodaySplit {
  const sorted = [...lessons].sort((a, b) => a.start.localeCompare(b.start));
  const nowIdx = sorted.findIndex(l => l.start <= nowHHmm && nowHHmm < l.end);
  if (nowIdx >= 0) {
    return { now: sorted[nowIdx], next: null, rest: sorted.slice(nowIdx + 1), hasLessons: true };
  }
  const nextIdx = sorted.findIndex(l => l.start > nowHHmm);
  if (nextIdx >= 0) {
    return { now: null, next: sorted[nextIdx], rest: sorted.slice(nextIdx + 1), hasLessons: true };
  }
  return { now: null, next: null, rest: [], hasLessons: sorted.length > 0 };
}

export function splitTodayAt(week: TimetableWeek | undefined, date: SchoolDate, now: Date): TodaySplit {
  return splitToday(lessonsOn(week, date), formatTime(now));
}

export type LessonStatus = 'past' | 'now' | 'upcoming';

/** Where a lesson stands at `nowHHmm` (Beirut wall time) on its own day. */
export function lessonStatusAt(lesson: Pick<TimetableLesson, 'start' | 'end'>, nowHHmm: string): LessonStatus {
  if (lesson.end <= nowHHmm) {
    return 'past';
  }
  return lesson.start <= nowHHmm ? 'now' : 'upcoming';
}

/** The Monday of the school week to show: this week, or next week on Saturday and Sunday. */
export function schoolWeekStart(today: SchoolDate): SchoolDate {
  const monday = weekOf(today).start;
  return weekdayIndex(today) >= 5 ? addSchoolDays(monday, 7) : monday;
}
