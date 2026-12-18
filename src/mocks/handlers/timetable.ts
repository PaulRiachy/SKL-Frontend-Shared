// §6d Timetable handler (spec-timetable-calendar.md #17, spec-screens #06). The weekly pattern
// (seed/timetable.ts) merged with one-off online lessons. S/P pass studentId; teachers omit it and get
// className instead of teacher per period.
import { endpoints } from '../../api/endpoints';
import { problem, registerMockHandler } from '../../api/transport/mockRegistry';
import type { TimetableDay, TimetableLesson, TimetablePeriod, TimetableWeek } from '../../api/types/timetable';
import { withCaller } from '../auth';
import { db, find } from '../db';
import { isEmpty } from '../scenarios';
import { BELLS, BREAKS, CLASS_PATTERNS, DAY_END, DAY_START, ONLINE_LESSONS, SUBJECT_ROOMS } from '../seed/timetable';
import type { Locale } from '../../api/types/common';
import { accessStudent, localeOf } from './access';

export type Weekday = 1 | 2 | 3 | 4 | 5;

/** "Ms. Dana Khoury" → "Ms. Khoury", "Ms. Carole Abi Nader" → "Ms. Abi Nader" (spec example style). */
export function shortTeacherName(displayName: string): string {
  const parts = displayName.trim().split(/\s+/);
  return parts.length > 2 ? [parts[0], ...parts.slice(2)].join(' ') : displayName;
}

export function addDays(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function isMonday(isoDate: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
    return false;
  }
  const d = new Date(`${isoDate}T12:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === isoDate && d.getUTCDay() === 1;
}

export function lessonFor(classId: string, weekday: Weekday, period: number): Omit<TimetableLesson, 'teacher' | 'className'> | null {
  const code = CLASS_PATTERNS[classId]?.[weekday]?.[period - 1];
  const bell = BELLS.find(b => b.period === period);
  if (!code || !bell) {
    return null;
  }
  const joinUrl = ONLINE_LESSONS[classId]?.[weekday]?.[period];
  return {
    type: 'period',
    period,
    start: bell.start,
    end: bell.end,
    subject: find.subject(code)?.name ?? code,
    code,
    room: SUBJECT_ROOMS[code] ?? find.class(classId)?.room ?? null,
    online: joinUrl ? true : null,
    joinUrl: joinUrl ?? null,
  };
}

export function teacherOf(classId: string, code: string): string | undefined {
  const a = db.teachingAssignments.find(x => x.classId === classId && x.subjectCode === code);
  const u = a ? find.user(a.teacherId) : undefined;
  return u ? shortTeacherName(u.displayName) : undefined;
}

/** Periods for one weekday, breaks inserted after their period. */
function dayPeriods(lessonAt: (period: number) => TimetableLesson | null, locale: Locale): TimetablePeriod[] {
  const out: TimetablePeriod[] = [];
  for (const bell of BELLS) {
    const lesson = lessonAt(bell.period);
    if (lesson) {
      out.push(lesson);
    }
    const br = BREAKS.find(b => b.afterPeriod === bell.period);
    if (br) {
      out.push({ type: 'break', label: br.label[locale], start: br.start, end: br.end });
    }
  }
  // Drop a trailing break (no lessons after it).
  while (out.length && out[out.length - 1].type === 'break') {
    out.pop();
  }
  return out.some(p => p.type === 'period') ? out : [];
}

export function registerTimetableHandlers(): void {
  registerMockHandler(endpoints.timetable.week, req =>
    withCaller<TimetableWeek>(req, user => {
      const weekOf = String(req.query.weekOf ?? '');
      if (!isMonday(weekOf)) {
        return problem(400, 'INVALID_FIELDS', 'weekOf must be a Monday', { weekOf: ['Must be a Monday (YYYY-MM-DD).'] });
      }
      const studentId = req.query.studentId ? String(req.query.studentId) : undefined;
      const asTeacher = user.roles.includes('teacher') && !studentId;

      let lessonAt: (weekday: Weekday, period: number) => TimetableLesson | null;
      if (asTeacher) {
        const mine = db.teachingAssignments.filter(a => a.teacherId === user.id);
        lessonAt = (weekday, period) => {
          for (const a of mine) {
            const l = lessonFor(a.classId, weekday, period);
            if (l && l.code === a.subjectCode) {
              return { ...l, teacher: null, className: find.class(a.classId)?.name ?? a.classId };
            }
          }
          return null;
        };
      } else {
        const access = accessStudent(user, studentId);
        if (!access.ok) {
          return studentId ? access.error : problem(400, 'INVALID_FIELDS', 'studentId is required');
        }
        const classId = access.student.classId;
        lessonAt = (weekday, period) => {
          const l = lessonFor(classId, weekday, period);
          if (!l) {
            return null;
          }
          const teacher = teacherOf(classId, l.code);
          return { ...l, teacher: teacher ?? null, className: null };
        };
      }

      const locale = localeOf(req.headers);
      const days: TimetableDay[] = ([1, 2, 3, 4, 5] as Weekday[]).map(weekday => ({
        date: addDays(weekOf, weekday - 1),
        periods: isEmpty(req) ? [] : dayPeriods(period => lessonAt(weekday, period), locale),
      }));
      return { body: { weekOf, dayStart: DAY_START, dayEnd: DAY_END, days } };
    }),
  );
}
