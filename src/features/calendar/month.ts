// Calendar list helpers for #07 Calendar (spec-screens #07: one request per month, tapping a day filters
// on the phone). The month arithmetic lives in utils/month.ts.
import type { CalendarItem, CalendarItemType } from '../../api/types/calendar';
import type { SchoolDate } from '../../utils/dates';
import { monthOf, type MonthKey } from '../../utils/month';

export { addMonths, monthGrid, monthOf, monthRange, type MonthKey } from '../../utils/month';

/** Last day of an item (a multi-day event runs `date` to `endDate`, inclusive). */
export function lastDay(item: Pick<CalendarItem, 'date' | 'endDate'>): SchoolDate {
  return item.endDate && item.endDate > item.date ? item.endDate : item.date;
}

/** The item is on `day` (first day, last day or in between). */
export function coversDay(item: Pick<CalendarItem, 'date' | 'endDate'>, day: SchoolDate): boolean {
  return item.date <= day && day <= lastDay(item);
}

/** The item touches the month (a multi-day event can start in the month before). */
export function inMonth(item: Pick<CalendarItem, 'date' | 'endDate'>, month: MonthKey): boolean {
  return monthOf(item.date) <= month && month <= monthOf(lastDay(item));
}

function nextDay(day: SchoolDate): SchoolDate {
  return new Date(Date.parse(`${day}T12:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
}

/** The type of every item per day, in list order (MonthCalendar dots per distinct type, counts items). A multi-day event marks each of its days. */
export function typesByDate(items: readonly CalendarItem[]): Record<SchoolDate, CalendarItemType[]> {
  const out: Record<SchoolDate, CalendarItemType[]> = {};
  for (const item of items) {
    const end = lastDay(item);
    for (let day = item.date; day <= end; day = nextDay(day)) {
      (out[day] ??= []).push(item.type);
    }
  }
  return out;
}

export type ListMode = 'upcoming' | 'month' | 'day';

/**
 * What the list under the grid shows. A selected day wins. Otherwise: the current month lists items from
 * today on ("Upcoming"), a future month lists all of it ("Upcoming"), a past month lists all of it
 * ("Events this month").
 */
export function listFor(
  items: readonly CalendarItem[],
  month: MonthKey,
  today: SchoolDate,
  selected: SchoolDate | null,
): { mode: ListMode; items: CalendarItem[] } {
  if (selected) {
    return { mode: 'day', items: items.filter(i => coversDay(i, selected)) };
  }
  const current = monthOf(today);
  if (month < current) {
    return { mode: 'month', items: [...items] };
  }
  return { mode: 'upcoming', items: month === current ? items.filter(i => lastDay(i) >= today) : [...items] };
}
