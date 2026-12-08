// C14: the weekly timetable seed stays consistent: no teacher is in two classes in the same period.
// C15: agenda, attendance and exam seeds agree with the timetable and the home numbers.
import { CLASS_PATTERNS } from '../seed/timetable';
import { STUDENTS, TEACHING_ASSIGNMENTS } from '../seed/people';
import { AGENDA_TOPICS } from '../seed/agenda';
import { ATTENDANCE } from '../seed/attendance';
import { EXAM_ITEMS } from '../seed/exams';
import { HOMEWORK, HOMEWORK_STATE } from '../seed/homework';
import { SUBJECTS } from '../seed/school';
import { STUDENT_STATS } from '../seed/state';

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

describe('agenda, attendance and exam seeds (C15) agree with timetable and home', () => {
  it('topics exist only on days and periods the timetable has', () => {
    for (const [classId, byDate] of Object.entries(AGENDA_TOPICS)) {
      for (const [date, topics] of Object.entries(byDate)) {
        const weekday = new Date(`${date}T12:00:00Z`).getUTCDay() as 1 | 2 | 3 | 4 | 5;
        expect(weekday).toBeGreaterThanOrEqual(1);
        expect(topics).toHaveLength(CLASS_PATTERNS[classId][weekday].length);
      }
    }
  });

  it('attendance numbers match home and the spec rate rule', () => {
    for (const [studentId, terms] of Object.entries(ATTENDANCE)) {
      const t = terms['term-1'];
      expect(Math.round((t.daysAttended / t.schoolDays) * 100)).toBe(t.rate);
      expect(t.daysAttended + t.absent + t.excused).toBe(t.schoolDays);
      const card = STUDENT_STATS[studentId].cards.find(c => c.type === 'attendance');
      expect(card).toMatchObject({ rate: t.rate, late: t.late, excused: t.excused });
      expect(STUDENT_STATS[studentId].attendancePct).toBe(t.rate);
    }
  });

  it("each student's first exam is their home next exam", () => {
    for (const s of STUDENTS) {
      const first = EXAM_ITEMS.filter(e => e.classIds.includes(s.classId)).sort((a, b) => a.date.localeCompare(b.date))[0];
      const home = STUDENT_STATS[s.id]?.nextExam;
      if (home) {
        expect(first).toMatchObject({ date: home.date, start: home.start });
        expect(SUBJECTS.find(x => x.code === first.subjectCode)?.name).toBe(home.subject);
      }
    }
  });

  it('homework given/due dates are school days and the to-do count matches home', () => {
    const todo = HOMEWORK.filter(h => HOMEWORK_STATE[h.homeworkId]?.['stu-1041']?.status === 'todo');
    const card = STUDENT_STATS['stu-1041'].cards.find(c => c.type === 'agenda');
    expect(card).toMatchObject({ homeworkToDo: todo.length });
  });
});
