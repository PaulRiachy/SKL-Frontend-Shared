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
  /** Our additions (ADR-042): the row shows the class and the subject chip without a second request. */
  group: string;
  subject: string;
  subjectCode?: string | null;
}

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
