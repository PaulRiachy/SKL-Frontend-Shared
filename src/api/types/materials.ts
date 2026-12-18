// §6n Class materials (docs/reference/spec-materials-library.md #79 #80, spec-screens.md #27 #28).
import type { CursorQuery, IsoDate, Uuid } from './common';

export type MaterialsView = 'lessons' | 'revision' | 'textbooks';

export type MaterialKind = 'boardPhoto' | 'pdf' | 'slides' | 'video' | 'link';

export type MaterialCategory = 'lesson' | 'pastPaper' | 'summary' | 'studyResource' | 'textbook';

/** One material. `fileId` for files, `url` for links (the #27 example omits fields a link has no use for). */
export interface MaterialItem {
  materialId: Uuid;
  fileId?: Uuid | null;
  title: string;
  kind: MaterialKind;
  /** The #27 example's link item omits it. */
  category?: MaterialCategory | null;
  /** Omitted for links in the #27 example. */
  contentType?: string | null;
  sizeBytes?: number | null;
  pages?: number | null;
  durationSec?: number | null;
  /** Links only. */
  url?: string | null;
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
  subjectCode?: string | null;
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
  subjectCode?: string | null;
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
  missed?: MissedLessons[] | null;
  availableSubjects?: AvailableSubject[] | null;
  groups?: MaterialLessonGroup[] | null;
  nextBefore?: IsoDate | null;
  subjects?: MaterialSubjectGroup[] | null;
  items?: MaterialItem[] | null;
}

export interface MaterialsQuery extends CursorQuery {
  view: MaterialsView;
  subjectId?: Uuid;
}

// ---- Teacher side (C35, spec-materials-library.md #81–#85, spec-screens #27 #67 #68 #69) ----

/** Where a class material sits: under a lesson, in revision, or a textbook. */
export type MaterialSection = 'lesson' | 'revision' | 'textbook';

/** One row of GET /classes/{classId}/materials (all three sections at once; the tabs filter on the phone). */
export interface ClassMaterial {
  id: Uuid;
  title: string;
  kind: MaterialKind;
  section: MaterialSection;
  /** Lesson materials only. */
  lessonId?: Uuid | null;
  /** The lesson's date and period (lesson materials; null for revision and textbooks). */
  date?: IsoDate | null;
  period?: number | null;
  /** Files carry a `fileId`, links a `url`. */
  fileId?: Uuid | null;
  url?: string | null;
  /** Hidden from students and parents. */
  hidden: boolean;
  seenCount: number;
  totalStudents: number;
}

export interface ClassMaterialsResponse {
  items: ClassMaterial[];
}

/** POST /materials: JSON with a `fileId` (the file was uploaded first), or a `url` for a link. */
export interface CreateMaterialRequest {
  classId: Uuid;
  /** The lesson's day and period: lesson posts only (revision and textbooks sit under no lesson). */
  date?: IsoDate | null;
  period?: number | null;
  section: MaterialSection;
  kind: MaterialKind;
  category?: MaterialCategory;
  title: string;
  fileId?: Uuid;
  url?: string;
  /** Tell the class a new material is up. */
  notify: boolean;
}

/** 201: the new material (a superset of the spec's `{id}`) and whether the notification was queued (spec #67). */
export interface CreateMaterialResponse extends ClassMaterial {
  notificationStatus: 'queued' | 'none';
}

/** Any of these (rename, move to Revision, hide or show). */
export interface UpdateMaterialRequest {
  title?: string;
  section?: MaterialSection;
  hidden?: boolean;
}

export interface MaterialViewStudent {
  studentId: Uuid;
  name: string;
  seen: boolean;
  /** ISO instant of the first view; null when not seen. */
  firstSeenAt?: string | null;
}

/** GET /materials/{materialId}/views: only student views count (a teacher preview is not sent). */
export interface MaterialViewsResponse {
  seenCount: number;
  totalStudents: number;
  students: MaterialViewStudent[];
}

export const MATERIAL_TITLE_MAX = 120;
