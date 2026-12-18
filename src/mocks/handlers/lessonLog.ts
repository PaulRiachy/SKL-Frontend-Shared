// §6m Lesson log handlers (spec-agenda-lessons.md #77, #78; spec-screens #65, #66; C34, ADR-042).
// A lesson is one timetable slot (class + date + period) taught by the caller's subject. Rules:
// - list: the caller's slots in [from, to] that have started their day: past days, plus today's periods that ended.
//   A slot is `logged` when the teacher saved it (db.lessonLog), when the seed has a topic for it (EB9 B), or when it is
//   a past slot of a class without seeded topics (generated, except about one in five: those are `notLogged`, so the
//   "missing" banner has something to show). Today's ended slots there are `notLogged` too. `missingCount` = the not-logged slots in the range.
// - save (PUT, upsert): 403 CLASS_NOT_ASSIGNED, 422 VALIDATION (chapter and covered are required),
//   422 LESSON_NOT_FINISHED (the slot has not ended, or is not a lesson of the caller's), the term-locked 422 is not mocked.
// Error codes are ours (ADR-042).
import { endpoints } from '../../api/endpoints';
import { problem, registerMockHandler } from '../../api/transport/mockRegistry';
import {
  LESSON_CHAPTER_MAX,
  LESSON_COVERED_MAX,
  LESSON_LOG_MAX_RANGE_DAYS,
  type LessonLogItem,
  type LessonLogResponse,
  type SaveLessonResponse,
} from '../../api/types/lessonLog';
import { withCaller } from '../auth';
import { mockClock } from '../clock';
import { db, find, nextId } from '../db';
import { isEmpty } from '../scenarios';
import { AGENDA_LESSONS, AGENDA_TOPICS } from '../seed/agenda';
import { BELLS } from '../seed/timetable';
import { beirutDate } from './home';
import { addDays, lessonFor, type Weekday } from './timetable';

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** 1 = Monday … 7 = Sunday. */
export function isoWeekday(date: string): number {
  const day = new Date(`${date}T12:00:00Z`).getUTCDay();
  return day === 0 ? 7 : day;
}

/** 'HH:mm' in Asia/Beirut. */
export function beirutClock(now: Date): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Beirut',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(now);
}

export const slotKey = (classId: string, date: string, period: number) =>
  `${classId}|${date}|${period}`;

export interface LessonState {
  lessonId: string;
  chapter: string;
  covered: string;
}

const GENERATED_CHAPTER = 'Ch.3 Radicals — practice exercises';
const GENERATED_COVERED = 'Mixed practice; corrections on the board.';

/** The log of one slot, or null (not logged). */
export function lessonStateOf(
  classId: string,
  date: string,
  period: number,
): LessonState | null {
  const saved = db.lessonLog[slotKey(classId, date, period)];
  if (saved) {
    return saved;
  }
  const seeded = AGENDA_TOPICS[classId];
  if (seeded) {
    const topic = seeded[date]?.[period - 1];
    return topic
      ? {
          lessonId:
            AGENDA_LESSONS[classId]?.[date]?.[period]?.lessonId ??
            `les-${classId}-${date}-${period}`,
          chapter: topic,
          covered: topic,
        }
      : null;
  }
  // A class without seeded topics: its past lessons are logged, except about one in five (a stable pick), so the
  // "missing" banner and the "Log now" buttons have something to show.
  const today = beirutDate(mockClock.now());
  let h = 7;
  for (const ch of slotKey(classId, date, period)) {
    h = (h * 31 + ch.charCodeAt(0)) % 100003;
  }
  return date < today && h % 5 !== 0
    ? {
        lessonId: `les-${classId}-${date}-${period}`,
        chapter: GENERATED_CHAPTER,
        covered: GENERATED_COVERED,
      }
    : null;
}

/** Has the slot ended (a past day, or today after the bell)? */
export function slotEnded(date: string, period: number): boolean {
  const now = mockClock.now();
  const today = beirutDate(now);
  if (date < today) {
    return true;
  }
  const bell = BELLS.find(b => b.period === period);
  return date === today && !!bell && bell.end <= beirutClock(now);
}

/** The caller's slot (a timetable lesson of their subject in the class) or undefined. */
export function ownSlot(
  teacherId: string,
  classId: string,
  date: string,
  period: number,
) {
  const mine = db.teachingAssignments.filter(
    x => x.teacherId === teacherId && x.classId === classId,
  );
  const wd = isoWeekday(date);
  if (mine.length === 0 || wd > 5) {
    return undefined;
  }
  const lesson = lessonFor(classId, wd as Weekday, period);
  return lesson && mine.some(a => a.subjectCode === lesson.code) ? lesson : undefined;
}

export function registerLessonLogHandlers(): void {
  registerMockHandler(endpoints.lessonLog.list, req =>
    withCaller<LessonLogResponse>(req, user => {
      if (!user.roles.includes('teacher')) {
        return problem(403, 'FORBIDDEN', 'Teachers only');
      }
      const from = String(req.query.from ?? '');
      const to = String(req.query.to ?? '');
      if (!ISO_DATE.test(from) || !ISO_DATE.test(to) || from > to || Date.parse(to) - Date.parse(from) >= LESSON_LOG_MAX_RANGE_DAYS * 86_400_000) {
        return problem(
          400,
          'INVALID_FIELDS',
          'from and to must be dates, from ≤ to',
        );
      }
      if (isEmpty(req)) {
        return { body: { missingCount: 0, items: [] } };
      }
      const items: LessonLogItem[] = [];
      for (
        let d = to, guard = 0;
        d >= from && guard < 120;
        d = addDays(d, -1), guard += 1
      ) {
        for (const a of db.teachingAssignments.filter(
          (x, i, all) => x.teacherId === user.id && all.findIndex(y => y.teacherId === x.teacherId && y.classId === x.classId) === i,
        )) {
          for (const bell of BELLS) {
            const lesson = ownSlot(user.id, a.classId, d, bell.period);
            if (!lesson || !slotEnded(d, bell.period)) {
              continue;
            }
            const state = lessonStateOf(a.classId, d, bell.period);
            items.push({
              lessonId: state?.lessonId ?? null,
              classId: a.classId,
              date: d,
              period: bell.period,
              chapter: state?.chapter ?? null,
              covered: state?.covered ?? null,
              status: state ? 'logged' : 'notLogged',
              reviewed: !!state && addDays(d, 3) < beirutDate(mockClock.now()),
              materialsCount:
                AGENDA_LESSONS[a.classId]?.[d]?.[bell.period]?.materials ?? 0,
            });
          }
        }
      }
      // Newest day first, then by period.
      items.sort((x, y) =>
        x.date === y.date ? x.period - y.period : x.date < y.date ? 1 : -1,
      );
      return {
        body: {
          missingCount: items.filter(i => i.status === 'notLogged').length,
          items,
        },
      };
    }),
  );

  registerMockHandler(endpoints.lessonLog.save, req =>
    withCaller<SaveLessonResponse>(req, user => {
      if (!user.roles.includes('teacher')) {
        return problem(403, 'FORBIDDEN', 'Teachers only');
      }
      const classId = String(req.path.classId ?? '');
      const date = String(req.path.date ?? '');
      const period = Number(req.path.period);
      if (!find.class(classId)) {
        return problem(404, 'NOT_FOUND', 'Unknown class');
      }
      if (
        !db.teachingAssignments.some(
          x => x.teacherId === user.id && x.classId === classId,
        )
      ) {
        return problem(
          403,
          'CLASS_NOT_ASSIGNED',
          'You do not teach this class',
        );
      }
      const chapter =
        typeof req.body?.chapter === 'string' ? req.body.chapter.trim() : '';
      const covered =
        typeof req.body?.covered === 'string' ? req.body.covered.trim() : '';
      const errors: Record<string, string[]> = {};
      if (!chapter || chapter.length > LESSON_CHAPTER_MAX) {
        errors.chapter = ['Add the chapter or topic.'];
      }
      if (!covered || covered.length > LESSON_COVERED_MAX) {
        errors.covered = ['Add what was covered.'];
      }
      if (
        !ISO_DATE.test(date) ||
        !Number.isInteger(period) ||
        Object.keys(errors).length
      ) {
        return problem(422, 'INVALID_FIELDS', 'Check the lesson', errors);
      }
      if (
        !ownSlot(user.id, classId, date, period) ||
        !slotEnded(date, period)
      ) {
        return problem(
          422,
          'LESSON_NOT_FINISHED',
          'This lesson has not finished yet',
        );
      }
      const key = slotKey(classId, date, period);
      const lessonId =
        db.lessonLog[key]?.lessonId ??
        lessonStateOf(classId, date, period)?.lessonId ??
        nextId('les');
      db.lessonLog[key] = { lessonId, chapter, covered };
      return { body: { lessonId, status: 'logged' } };
    }),
  );
}
