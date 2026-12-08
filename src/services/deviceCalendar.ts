// Local "Add to calendar" (spec #56: local, no request; ADR-021). Writes events to the device's primary
// writable calendar through react-native-calendar-events (v3 TurboModule). School dates and bell times are
// Asia/Beirut wall-clock times: they are converted to instants here and saved with the Beirut time zone,
// so the event shows at the right hour whatever the phone's zone. The caller shows the toast.
import RNCalendarEvents from 'react-native-calendar-events';
import { fromZonedTime } from 'date-fns-tz';
import { SCHOOL_TZ } from '../utils/dates';

export interface CalendarEntry {
  title: string;
  /** School date 'YYYY-MM-DD'. */
  date: string;
  /** Bell times 'HH:mm'. */
  start: string;
  end: string;
  location?: string;
  description?: string;
}

export type AddToCalendarResult = { status: 'added'; count: number } | { status: 'denied' } | { status: 'failed' };

/** Instant of a Beirut wall-clock time ('2026-11-26' + '08:00' → 06:00Z in November). */
export function beirutInstant(date: string, time: string): string {
  return fromZonedTime(`${date}T${time.slice(0, 5)}:00`, SCHOOL_TZ).toISOString();
}

async function ensurePermission(): Promise<boolean> {
  const current = await RNCalendarEvents.checkPermissions(false);
  if (current === 'authorized' || current === 'writeOnly') {
    return true;
  }
  if (current === 'restricted') {
    return false;
  }
  const asked = await RNCalendarEvents.requestPermissions(false);
  return asked === 'authorized' || asked === 'writeOnly';
}

/** Saves the entries one by one; 'failed' if any save fails (the ones before it stay saved). */
export async function addToDeviceCalendar(entries: readonly CalendarEntry[]): Promise<AddToCalendarResult> {
  try {
    if (!(await ensurePermission())) {
      return { status: 'denied' };
    }
    for (const e of entries) {
      await RNCalendarEvents.saveEvent(e.title, {
        startDate: beirutInstant(e.date, e.start),
        endDate: beirutInstant(e.date, e.end),
        timeZone: SCHOOL_TZ,
        ...(e.location ? { location: e.location } : {}),
        ...(e.description ? { description: e.description, notes: e.description } : {}),
      });
    }
    return { status: 'added', count: entries.length };
  } catch {
    return { status: 'failed' };
  }
}
