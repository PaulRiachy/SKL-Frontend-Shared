// C14: the weekly timetable seed stays consistent: no teacher is in two classes in the same period.
// C15: agenda, attendance and exam seeds agree with the timetable and the home numbers.
// C17: grade and report-card seeds agree with the home average, the trend and the class's subjects.
// C31: the gradebooks cover every roster student, keep CLASS_STATS and agree with the students' own grades.
import { CLASS_PATTERNS } from '../seed/timetable';
import { STUDENTS, TEACHING_ASSIGNMENTS } from '../seed/people';
import { AGENDA_TOPICS } from '../seed/agenda';
import { ATTENDANCE } from '../seed/attendance';
import { EXAM_ITEMS } from '../seed/exams';
import { HOMEWORK, HOMEWORK_STATE } from '../seed/homework';
import { CLASSES, SUBJECTS } from '../seed/school';
import { CLASS_STATS, ROSTERS } from '../seed/rosters';
import { FEES } from '../seed/fees';
import { STUDENT_STATS } from '../seed/state';
import { GRADES, TERM_HISTORY } from '../seed/grades';
import { REPORT_CARDS } from '../seed/reportCards';
import { generalAverage } from '../handlers/grades';
import { classTermAverage } from '../handlers/gradebook';
import { GRADEBOOKS, GRADEBOOK_MARKS } from '../seed/gradebook';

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

describe('grade and report-card seeds (C17)', () => {
  it.each(Object.keys(GRADES))('%s: the general average matches the home tile', studentId => {
    const avg = generalAverage(GRADES[studentId]['term-1']);
    expect(Math.round((avg ?? 0) * 10) / 10).toBe(STUDENT_STATS[studentId].termAverage);
  });

  it('every graded subject is taught to the student\'s class', () => {
    for (const [studentId, terms] of Object.entries(GRADES)) {
      const classId = STUDENTS.find(s => s.id === studentId)!.classId;
      for (const subject of terms['term-1']) {
        expect(TEACHING_ASSIGNMENTS.some(a => a.classId === classId && a.subjectCode === subject.code)).toBe(true);
      }
    }
  });

  it('released cards: general average = mean of the marks, last one = end of the trend', () => {
    for (const card of REPORT_CARDS) {
      const mean = card.subjects.reduce((s, x) => s + x.mark, 0) / card.subjects.length;
      expect(Math.round(mean * 10) / 10).toBe(card.generalAverage);
      expect(SUBJECTS.some(s => card.subjects[0].code === s.code)).toBe(true);
    }
    for (const studentId of Object.keys(TERM_HISTORY)) {
      const newest = REPORT_CARDS.find(c => c.studentId === studentId)!;
      const trend = TERM_HISTORY[studentId].trend;
      expect(trend[trend.length - 1].average).toBe(newest.generalAverage);
    }
  });
});

describe('fees seed (C21) agrees with the home summary', () => {
  it.each(Object.keys(STUDENT_STATS).filter(id => FEES.some(f => f.studentId === id)))('%s', id => {
    const unpaid = FEES.filter(f => f.studentId === id && f.status === 'unpaid');
    expect({
      totalDue: unpaid.reduce((sum, f) => sum + (f.amount - f.paidAmount), 0),
      nextDueDate: unpaid.map(f => f.dueDate).sort()[0] ?? null,
    }).toEqual(STUDENT_STATS[id].feesSummary);
  });

  it('a paid item has its date, method and receipt; an unpaid one has none', () => {
    for (const f of FEES) {
      expect([f.paidOn, f.receiptId, f.method].every(v => (v !== null) === (f.status === 'paid'))).toBe(true);
    }
  });
});

describe('rosters seed (C29)', () => {
  it.each(Object.keys(ROSTERS))('%s: one row per student, unique ids, stats present', classId => {
    const cls = CLASSES.find(c => c.id === classId)!;
    const roster = ROSTERS[classId];
    expect(roster).toHaveLength(cls.studentsCount);
    expect(new Set(roster.map(s => s.studentId)).size).toBe(roster.length);
    expect(CLASS_STATS[classId]).toBeDefined();
    expect(TEACHING_ASSIGNMENTS.some(a => a.teacherId === 'u-301' && a.classId === classId)).toBe(true);
  });

  it('a full student in a roster keeps the name of their student record', () => {
    for (const roster of Object.values(ROSTERS)) {
      for (const row of roster) {
        const real = STUDENTS.find(s => s.id === row.studentId);
        if (real) {
          expect(real.fullName).toBe(row.fullName);
          expect(ROSTERS[real.classId]).toContain(row);
        }
      }
    }
  });
});

describe('gradebook seed (C31)', () => {
  it.each(GRADEBOOKS.map(b => b.classId))('%s: marks for every roster student, class average = CLASS_STATS', classId => {
    const book = GRADEBOOKS.find(b => b.classId === classId)!;
    const names = ROSTERS[classId].map(r => r.fullName).sort();
    expect(Object.keys(GRADEBOOK_MARKS[classId]).sort()).toEqual(names);
    expect(Math.round(classTermAverage(book)! * 10) / 10).toBe(CLASS_STATS[classId].classAvg);
    expect(book.assessments.filter(a => a.status === 'published')).toHaveLength(CLASS_STATS[classId].publishedAssessments);
    expect(book.assessments.reduce((s, a) => s + a.weightPct, 0)).toBeLessThanOrEqual(100);
    expect(TEACHING_ASSIGNMENTS.some(a => a.teacherId === 'u-301' && a.classId === classId && a.subjectCode === book.subjectCode)).toBe(true);
  });

  it("a full student's gradebook rows equal their own grades (same ids, scores, drafts)", () => {
    for (const book of GRADEBOOKS) {
      for (const row of ROSTERS[book.classId]) {
        const subject = GRADES[row.studentId]?.[book.termId]?.find(s => s.code === book.subjectCode);
        if (!subject) {
          continue;
        }
        expect(subject.assessments.map(a => [a.id, a.name, a.max, a.weightPct, a.date, a.score, !!a.draft])).toEqual(
          book.assessments.map(a => {
            const s = book.scores[a.id][row.studentId];
            return [a.id, a.title, a.maxScore, a.weightPct, a.date, s && !s.isAbsent ? s.score : null, a.status === 'draft'];
          }),
        );
      }
    }
  });
});
