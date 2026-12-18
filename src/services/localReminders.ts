// Local reminders (no request): "Remind me" on an exam (spec #56, ADR-021) and "Notify me" on a locked report card
// (spec #49). Scheduled on the phone (C39, services/notifications.ts); signing out cancels them.
// Times are distances from `currentNow()`: the mock clock is pinned, the phone's is not.
import { currentNow } from '../hooks/useNow';
import { currentLanguage, i18n } from '../i18n';
import { isoLTR } from '../i18n/isoLTR';
import { userStorage } from '../store/mmkv';
import { beirutInstant, formatDay } from '../utils/dates';
import { requestNotificationPermission, scheduleNotification } from './notifications';

/** `blocked`: notifications are off for the app. `tooLate`: no useful time is left. */
export type ReminderResult = 'set' | 'blocked' | 'tooLate';

const EVENING_BEFORE = '18:00';
const RELEASE_MORNING = '08:00';
const HOUR_MS = 3_600_000;
const PREFIX = 'reminder:';

/** Reminders keep their notification id between firings; pushes have one id each. */
export const isReminderId = (id: string): boolean => id.startsWith(PREFIX);

export interface RevisionReminder {
  /** Stable key, e.g. the examSessionItemId (setting it twice replaces it). */
  id: string;
  title: string;
  /** School date of the exam 'YYYY-MM-DD'. */
  date: string;
  /** Bell time 'HH:mm'. */
  start: string;
  /** Parents: the child to switch to on a tap. */
  studentId?: string;
}

export interface ReleaseReminder {
  /** Stable key, e.g. `reportCard:<studentId>:<termId>`. */
  id: string;
  title: string;
  /** School date of the release 'YYYY-MM-DD'. */
  date: string;
  studentId?: string;
}

/** 18:00 the evening before the exam; past that, an hour before it starts. Null: too late for both. */
export function revisionReminderAt(date: string, start: string, now: Date): Date | null {
  const dayBefore = new Date(Date.parse(`${date}T00:00:00Z`) - 24 * HOUR_MS).toISOString().slice(0, 10);
  const times = [beirutInstant(dayBefore, EVENING_BEFORE), new Date(beirutInstant(date, start).getTime() - HOUR_MS)];
  return times.find(t => t > now) ?? null;
}

// The set reminders, in the user's storage (wiped on sign-out with the notifications themselves).
type Kind = 'revision' | 'release';
const storeKey = (kind: Kind) => `reminders.${kind}`;

function read<T>(kind: Kind): Record<string, T> {
  try {
    return JSON.parse(userStorage.getString(storeKey(kind)) ?? '{}') as Record<string, T>;
  } catch {
    return {};
  }
}

async function schedule<T extends { id: string; title: string; studentId?: string }>(
  kind: Kind,
  reminder: T,
  at: Date | null,
  body: string,
  screen: string,
): Promise<ReminderResult> {
  const delay = at ? at.getTime() - currentNow().getTime() : 0;
  if (delay <= 0) {
    return 'tooLate';
  }
  if (!(await requestNotificationPermission())) {
    return 'blocked';
  }
  await scheduleNotification(
    {
      id: `${PREFIX}${reminder.id}`,
      title: reminder.title,
      body,
      data: { screen, ...(reminder.studentId ? { studentId: reminder.studentId } : {}) },
      channel: 'reminders',
    },
    Date.now() + delay,
  );
  userStorage.set(storeKey(kind), JSON.stringify({ ...read<T>(kind), [reminder.id]: reminder }));
  return 'set';
}

export function scheduleRevisionReminder(reminder: RevisionReminder): Promise<ReminderResult> {
  const { date, start } = reminder;
  const body = i18n.t('exams.reminderBody', { date: formatDay(date, currentLanguage(), 'medium'), time: isoLTR(start) });
  return schedule('revision', reminder, revisionReminderAt(date, start, currentNow()), body, 'ExamTimetable');
}

export function scheduleReleaseReminder(reminder: ReleaseReminder): Promise<ReminderResult> {
  const at = beirutInstant(reminder.date, RELEASE_MORNING);
  return schedule('release', reminder, at, i18n.t('reportCards.notifyBody'), 'ReportCards');
}

export function hasReleaseReminder(id: string): boolean {
  return id in read<ReleaseReminder>('release');
}

/** Tests. */
export const scheduledReminders = (): RevisionReminder[] => Object.values(read<RevisionReminder>('revision'));
export const scheduledReleaseReminders = (): ReleaseReminder[] => Object.values(read<ReleaseReminder>('release'));
export function clearReminders(): void {
  userStorage.remove(storeKey('revision'));
  userStorage.remove(storeKey('release'));
}
