// Subject chip codes (C41, ADR-058). The backend no longer sends `subjectCode` on homework, agenda, exams,
// materials, messaging or meetings. It still sends `code` on the timetable and on grades, so those hooks
// remember name → code here, and every chip asks `subjectCodeFor(name)`. Unknown name: its initials.
const known = new Map<string, string>();

const key = (name: string) => name.trim().toLocaleLowerCase();

/** Called by the timetable and grades hooks with every subject they receive. */
export function rememberSubjectCodes(pairs: ReadonlyArray<{ name?: string | null; code?: string | null }>): void {
  for (const { name, code } of pairs) {
    if (name && code) known.set(key(name), code);
  }
}

/** Initials of the first two words ("Physical Education" → "PE"); a single word gives its first two letters. */
export function subjectInitials(name: string): string {
  const words = name.split(/\s+/).filter(w => /\p{L}/u.test(w));
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
  return (words[0] ?? name).slice(0, 2);
}

/** The code the server sent for a subject name, else the code remembered from timetable/grades, else initials. */
export function subjectCodeFor(name: string | null | undefined, sent?: string | null): string {
  if (sent) return sent;
  if (!name) return '';
  return known.get(key(name)) ?? subjectInitials(name);
}

/** Tests only. */
export function resetSubjectCodes(): void {
  known.clear();
}
