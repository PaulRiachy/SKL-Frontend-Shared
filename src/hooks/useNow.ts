// "Now" for screens (ARCHITECTURE §3). Mock mode uses the pinned mock clock so screens match the
// prototype (Mon 16 Nov 2026, 09:41). Otherwise the device clock, refreshed every minute.
// Only for display ("Now" in the timetable, "today" headers): "late" and "due" come from the server.
import { useEffect, useState } from 'react';
import { mockClock } from '../mocks/clock';
import { isMockMode } from '../utils/env';

export function currentNow(): Date {
  return isMockMode() ? mockClock.now() : new Date();
}

export interface UseNowOptions {
  /** Re-render interval in ms. Default 60 s. 0 = never. Ignored in mock mode (the clock is pinned). */
  tickMs?: number;
}

export function useNow({ tickMs = 60_000 }: UseNowOptions = {}): Date {
  const [now, setNow] = useState<Date>(currentNow);
  const mock = isMockMode();
  useEffect(() => {
    if (mock || tickMs <= 0) {
      return;
    }
    const id = setInterval(() => setNow(new Date()), tickMs);
    return () => clearInterval(id);
  }, [mock, tickMs]);
  return now;
}
