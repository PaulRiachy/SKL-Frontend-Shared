// Local "Remind me" (spec #56: local, no request; ADR-021). A stub until C39 brings notifee and push:
// it records the request in memory and resolves, so the screen can show "Revision reminder set". C39
// replaces the body with a notifee trigger notification (same signature), e.g. the evening before at 18:00.

export interface RevisionReminder {
  /** Stable key, e.g. the examSessionItemId (setting it twice replaces it). */
  id: string;
  title: string;
  /** School date of the exam 'YYYY-MM-DD'. */
  date: string;
  /** Bell time 'HH:mm'. */
  start: string;
}

const scheduled = new Map<string, RevisionReminder>();

export async function scheduleRevisionReminder(reminder: RevisionReminder): Promise<void> {
  scheduled.set(reminder.id, reminder);
}

/** Tests and the C39 migration. */
export function scheduledReminders(): RevisionReminder[] {
  return [...scheduled.values()];
}

export function clearReminders(): void {
  scheduled.clear();
}
