// Mock clock (ARCHITECTURE §3, prototype-data: "today" is Mon 16 Nov 2026, "now" is 09:41 Beirut).
// Used by useNow (C05) and the mock handlers (expiry times, "today"). Tests move it with set().

/** 09:41 in Asia/Beirut (UTC+2 in November). */
export const MOCK_NOW_ISO = '2026-11-16T07:41:00Z';

let pinned = Date.parse(MOCK_NOW_ISO);

export const mockClock = {
  now(): Date {
    return new Date(pinned);
  },
  /** Tests and C07 scenarios move the clock. */
  set(iso: string): void {
    pinned = Date.parse(iso);
  },
  reset(): void {
    pinned = Date.parse(MOCK_NOW_ISO);
  },
};
