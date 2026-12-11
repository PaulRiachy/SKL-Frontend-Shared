// §6n Class materials (docs/reference/spec-materials-library.md #79 #80, spec-screens.md #27 #28).
import type { CursorQuery, IsoDate, Uuid } from './common';

export type MaterialsView = 'lessons' | 'revision' | 'textbooks';

export type MaterialKind = 'boardPhoto' | 'pdf' | 'slides' | 'video' | 'link';

export type MaterialCategory = 'lesson' | 'pastPaper' | 'summary' | 'studyResource' | 'textbook';

/** One material. `fileId` for files, `url` for links (the #27 example omits fields a link has no use for). */
export interface MaterialItem {
  materialId: Uuid;
  fileId: Uuid | null;
  title: string;
  kind: MaterialKind;
  /** The #27 example's link item omits it. */
  category: MaterialCategory | null;
  /** Omitted for links in the #27 example. */
  contentType: string | null;
  sizeBytes: number | null;
  pages: number | null;
  durationSec: number | null;
  /** Links only. */
  url: string | null;
  /** Per viewer: a parent's views are separate from the student's. */
  isNew: boolean;
}

/** A lesson the student missed, with the lesson titles to catch up on. */
export interface MissedLessons {
  date: IsoDate;
  /** e.g. `excused`, `unexcused`. */
  reason: string;
  lessons: string[];
}

export interface AvailableSubject {
  subjectId: Uuid;
  name: string;
}

/** One lesson and its materials (view=lessons). */
export interface MaterialLessonGroup {
  lessonId: Uuid;
  date: IsoDate;
  period: number;
  subject: string;
  /** ADR-024: optional subject code for the SubjectAvatar (as in agenda/homework, ADR-021). */
  subjectCode: string | null;
  teacher: string;
  lesson: string;
  /** The student was absent from this lesson. */
  absent: boolean;
  items: MaterialItem[];
}

/** One subject and its revision material (view=revision). ADR-024: the spec only says "groups by subject". */
export interface MaterialSubjectGroup {
  subjectId: Uuid;
  subject: string;
  subjectCode: string | null;
  items: MaterialItem[];
}

/**
 * GET /students/{studentId}/materials. One shape for the three views; the fields present depend on `view`
 * (ADR-024):
 * - lessons: `missed`, `availableSubjects`, `groups`, `nextBefore` (20 lessons per page, null on the last page)
 * - revision: `availableSubjects`, `subjects`
 * - textbooks: `items`
 */
export interface MaterialsResponse {
  missed: MissedLessons[] | null;
  availableSubjects: AvailableSubject[] | null;
  groups: MaterialLessonGroup[] | null;
  nextBefore: IsoDate | null;
  subjects: MaterialSubjectGroup[] | null;
  items: MaterialItem[] | null;
}

export interface MaterialsQuery extends CursorQuery {
  view: MaterialsView;
  subjectId?: Uuid;
}
