// Exam sheet duration ("120 min"): minutes between two bell times. The countdown itself uses
// utils/dates `daysBetween` (a display computation like the timetable's "Now", CONVENTIONS data rules).

/** Minutes between two bell times ('08:00' → '10:00' = 120). */
export function minutesBetween(start: string, end: string): number {
  const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
  return toMin(end) - toMin(start);
}
