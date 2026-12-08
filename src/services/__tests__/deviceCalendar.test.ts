// C15: local Add to calendar (react-native-calendar-events is mocked in the app's jest.setup.js).
import RNCalendarEvents from 'react-native-calendar-events';
import { addToDeviceCalendar, beirutInstant } from '../deviceCalendar';
import { clearReminders, scheduleRevisionReminder, scheduledReminders } from '../localReminders';

const api = RNCalendarEvents as unknown as {
  checkPermissions: jest.Mock;
  requestPermissions: jest.Mock;
  saveEvent: jest.Mock;
};

const french = { title: 'French exam', date: '2026-11-26', start: '08:00', end: '10:00', location: 'Hall A · Seat B-14' };

beforeEach(() => jest.clearAllMocks());

it('Beirut wall-clock → instant (UTC+2 in November)', () => {
  expect(beirutInstant('2026-11-26', '08:00')).toBe('2026-11-26T06:00:00.000Z');
});

it('saves each entry with Beirut times', async () => {
  await expect(addToDeviceCalendar([french])).resolves.toEqual({ status: 'added', count: 1 });
  expect(api.saveEvent).toHaveBeenCalledWith('French exam', {
    startDate: '2026-11-26T06:00:00.000Z',
    endDate: '2026-11-26T08:00:00.000Z',
    timeZone: 'Asia/Beirut',
    location: 'Hall A · Seat B-14',
  });
});

it('asks for permission when undetermined; denied → nothing saved', async () => {
  api.checkPermissions.mockResolvedValueOnce('undetermined');
  api.requestPermissions.mockResolvedValueOnce('denied');
  await expect(addToDeviceCalendar([french])).resolves.toEqual({ status: 'denied' });
  expect(api.saveEvent).not.toHaveBeenCalled();
});

it('a native error → failed', async () => {
  api.saveEvent.mockRejectedValueOnce(new Error('boom'));
  await expect(addToDeviceCalendar([french])).resolves.toEqual({ status: 'failed' });
});

it('Remind me (stub until C39) records one reminder per exam', async () => {
  clearReminders();
  await scheduleRevisionReminder({ id: 'ex-1', title: 'French', date: '2026-11-26', start: '08:00' });
  await scheduleRevisionReminder({ id: 'ex-1', title: 'French', date: '2026-11-26', start: '08:00' });
  expect(scheduledReminders()).toHaveLength(1);
});
