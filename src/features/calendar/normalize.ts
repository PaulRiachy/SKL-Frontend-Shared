// The backend names calendar items by source (homework, fee, booking, permission_slip) and marks holidays with
// `category`; the screens use our names (deadline, feeDue, meetingBooked, holiday). Unknown types become a plain
// event so a new server type never crashes the grid. Our own names pass through, so mocks need no change.
import type { CalendarItem, CalendarItemType, CalendarRange, CalendarWireItem, CalendarWireRange } from '../../api/types/calendar';

const OURS: readonly CalendarItemType[] = ['deadline', 'exam', 'event', 'meeting', 'meetingBooked', 'holiday', 'feeDue', 'invigilation'];

const FROM_WIRE: Record<string, CalendarItemType> = {
  homework: 'deadline',
  permission_slip: 'deadline',
  fee: 'feeDue',
  booking: 'meetingBooked',
  exam: 'exam',
  invigilation: 'invigilation',
};

export function normalizeCalendarItem(item: CalendarWireItem): CalendarItem {
  const raw = item.type as string;
  let type: CalendarItemType;
  if (raw === 'event') {
    // 'event' is also one of our names, so the holiday category is checked first.
    type = item.category === 'holiday' ? 'holiday' : 'event';
  } else if ((OURS as readonly string[]).includes(raw)) {
    type = raw as CalendarItemType;
  } else {
    type = FROM_WIRE[raw] ?? 'event';
  }
  return { ...item, type };
}

export function normalizeCalendarRange(range: CalendarWireRange): CalendarRange {
  return { ...range, items: (range.items ?? []).map(normalizeCalendarItem) };
}
