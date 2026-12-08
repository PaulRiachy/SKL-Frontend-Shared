// Calendar list helpers for #07 Calendar (spec-screens #07: one request per month, tapping a day filters
// on the phone). The month arithmetic lives in utils/month.ts.
import type { CalendarItem, CalendarItemType } from '../../api/types/calendar';
import type { SchoolDate } from '../../utils/dates';
import { monthOf, type MonthKey } from '../../utils/month';

export { addMonths, monthGrid, monthOf, monthRange, type MonthKey } from '../../utils/month';

/** The type of every item per day, in list order (MonthCalendar dots per distinct type, counts items). */
export function typesByDate(items: readonly CalendarItem[]): Record<SchoolDate, CalendarItemType[]> {
  const out: Record<SchoolDate, CalendarItemType[]> = {};
  for (const item of items) {
    (out[item.date] ??= []).push(item.type);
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
    return { mode: 'day', items: items.filter(i => i.date === selected) };
  }
  const current = monthOf(today);
  if (month < current) {
    return { mode: 'month', items: [...items] };
  }
  return { mode: 'upcoming', items: month === current ? items.filter(i => i.date >= today) : [...items] };
}
