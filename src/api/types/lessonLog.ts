// §6m Lesson log (docs/reference/spec-agenda-lessons.md #77, #78; spec-screens #65, #66; C34).
import type { IsoDate, Uuid } from './common';

export type LessonLogStatus = 'logged' | 'notLogged';

export interface LessonLogQuery {
  from: IsoDate;
  to: IsoDate;
}

export interface LessonLogItem {
  lessonId?: Uuid | null;
  classId: Uuid;
  date: IsoDate;
  period: number;
  chapter?: string | null;
  covered?: string | null;
  status: LessonLogStatus;
  reviewed: boolean;
  materialsCount: number;
}

/** The range of GET /teachers/me/lesson-log is at most this many days (from ≤ to, `to - from < 31`). */
export const LESSON_LOG_MAX_RANGE_DAYS = 31;

export interface LessonLogResponse {
  /** Lessons in the range that ended without a log. */
  missingCount: number;
  items: LessonLogItem[];
}

export const LESSON_CHAPTER_MAX = 120;
export const LESSON_COVERED_MAX = 500;

/** #78 PUT /classes/{classId}/lessons/{date}/{period}: upsert; the path carries class, date and period. */
export interface SaveLessonRequest {
  chapter: string;
  covered: string;
}

export interface SaveLessonResponse {
  lessonId: Uuid;
  status: 'logged';
}
