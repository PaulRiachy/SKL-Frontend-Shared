import { normalizeCalendarItem } from '../normalize';
import type { CalendarItem, CalendarWireItem } from '../../../api/types/calendar';

const item = (type: string, extra: Partial<CalendarItem> = {}): CalendarWireItem => ({ date: '2026-12-18', type: type as CalendarWireItem['type'], title: 'T', ...extra });

it('maps the backend type names to ours', () => {
  expect(normalizeCalendarItem(item('homework')).type).toBe('deadline');
  expect(normalizeCalendarItem(item('fee')).type).toBe('feeDue');
  expect(normalizeCalendarItem(item('booking')).type).toBe('meetingBooked');
  expect(normalizeCalendarItem(item('permission_slip')).type).toBe('deadline');
  expect(normalizeCalendarItem(item('exam')).type).toBe('exam');
  expect(normalizeCalendarItem(item('invigilation')).type).toBe('invigilation');
});

it('an event with category holiday is a holiday; any other event stays an event', () => {
  expect(normalizeCalendarItem(item('event', { category: 'holiday' })).type).toBe('holiday');
  expect(normalizeCalendarItem(item('event', { category: 'trip' })).type).toBe('event');
});

it('keeps our own names and falls back to event for an unknown type', () => {
  const ours = item('feeDue');
  expect(normalizeCalendarItem(ours)).toEqual(ours);
  expect(normalizeCalendarItem(item('something-new')).type).toBe('event');
});
