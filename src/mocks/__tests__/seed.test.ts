// C14: the weekly timetable seed stays consistent: no teacher is in two classes in the same period.
import { CLASS_PATTERNS } from '../seed/timetable';
import { TEACHING_ASSIGNMENTS } from '../seed/people';

describe('timetable seed', () => {
  it('no teacher teaches two classes at once', () => {
    const clashes: string[] = [];
    const seen = new Map<string, string>();
    for (const [classId, week] of Object.entries(CLASS_PATTERNS)) {
      for (const [weekday, codes] of Object.entries(week)) {
        codes.forEach((code, i) => {
          for (const a of TEACHING_ASSIGNMENTS.filter(x => x.classId === classId && x.subjectCode === code)) {
            const slot = `${a.teacherId} d${weekday} P${i + 1}`;
            const other = seen.get(slot);
            if (other && other !== classId) {
              clashes.push(`${slot}: ${other} + ${classId}`);
            }
            seen.set(slot, classId);
          }
        });
      }
    }
    expect(clashes).toEqual([]);
  });
});
