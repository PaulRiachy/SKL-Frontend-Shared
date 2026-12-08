// Month arithmetic on school dates (C14: #07 Calendar, C38 MonthCalendar). Months are 'YYYY-MM', days
// 'YYYY-MM-DD'. Weeks start on Monday (prototype calWD). No time zone involved.
import { addSchoolDays, weekdayIndex, type SchoolDate } from './dates';

/** 'YYYY-MM'. */
export type MonthKey = string;

export function monthOf(date: SchoolDate): MonthKey {
  return date.slice(0, 7);
}

export function addMonths(month: MonthKey, n: number): MonthKey {
  const [y, m] = month.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return d.toISOString().slice(0, 7);
}

/** First and last day of a month: the request range. */
export function monthRange(month: MonthKey): { from: SchoolDate; to: SchoolDate } {
  const from = `${month}-01`;
  const to = addSchoolDays(`${addMonths(month, 1)}-01`, -1);
  return { from, to };
}

/** Rows of 7 cells, Monday first; `null` for days outside the month. */
export function monthGrid(month: MonthKey): (SchoolDate | null)[][] {
  const { from, to } = monthRange(month);
  const cells: (SchoolDate | null)[] = Array.from({ length: weekdayIndex(from) }, () => null);
  for (let d = from; d <= to; d = addSchoolDays(d, 1)) {
    cells.push(d);
  }
  while (cells.length % 7) {
    cells.push(null);
  }
  const rows: (SchoolDate | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) {
    rows.push(cells.slice(i, i + 7));
  }
  return rows;
}
