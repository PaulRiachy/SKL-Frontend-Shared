import notifee from 'react-native-notify-kit';
import { mockClock } from '../../mocks/clock';
import { clearReminders, revisionReminderAt, scheduledReminders, scheduleReleaseReminder, scheduleRevisionReminder } from '../localReminders';

const trigger = notifee.createTriggerNotification as jest.Mock;

beforeEach(() => {
  clearReminders();
  trigger.mockClear();
});
afterEach(() => mockClock.reset());

describe('when a revision reminder fires', () => {
  it.each([
    ['the evening before, 18:00 Beirut', '2026-11-16T07:41:00Z', '2026-11-25T16:00:00.000Z'],
    ['an hour before, once that evening has passed', '2026-11-25T17:00:00Z', '2026-11-26T05:00:00.000Z'],
  ])('%s', (_name, now, at) => {
    expect(revisionReminderAt('2026-11-26', '08:00', new Date(now))?.toISOString()).toBe(at);
  });

  it('never, under an hour before the exam', () => {
    expect(revisionReminderAt('2026-11-26', '08:00', new Date('2026-11-26T05:30:00Z'))).toBeNull();
  });
});

const exam = { id: 'ex-1', title: 'French', date: '2026-11-26', start: '08:00', studentId: 's-1' };

it('schedules by distance from the (mock) clock, with the target in its data', async () => {
  const before = Date.now();
  await expect(scheduleRevisionReminder(exam)).resolves.toBe('set');
  const [notification, t] = trigger.mock.calls[0];
  const distance = Date.parse('2026-11-25T16:00:00Z') - mockClock.now().getTime();
  expect(Math.abs(t.timestamp - before - distance)).toBeLessThan(5000);
  expect(notification).toMatchObject({ id: 'reminder:ex-1', title: 'French', data: { screen: 'ExamTimetable', studentId: 's-1' } });
  await scheduleRevisionReminder(exam);
  expect(scheduledReminders()).toHaveLength(1);
});

it('a release reminder fires at 08:00 Beirut on the day', async () => {
  const before = Date.now();
  await scheduleReleaseReminder({ id: 'rc', title: 'Report card', date: '2026-12-11' });
  const distance = Date.parse('2026-12-11T06:00:00Z') - mockClock.now().getTime();
  expect(Math.abs(trigger.mock.calls[0][1].timestamp - before - distance)).toBeLessThan(5000);
});

it('says so when it is too late or notifications are off, and records nothing', async () => {
  await expect(scheduleRevisionReminder({ ...exam, date: '2026-11-10' })).resolves.toBe('tooLate');
  (notifee.requestPermission as jest.Mock).mockResolvedValueOnce({ authorizationStatus: 0 });
  await expect(scheduleRevisionReminder(exam)).resolves.toBe('blocked');
  expect(trigger).not.toHaveBeenCalled();
  expect(scheduledReminders()).toEqual([]);
});
