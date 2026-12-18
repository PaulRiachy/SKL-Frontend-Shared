// §6n Class-materials handlers, student/parent side (spec-materials-library.md #79 #80, spec-screens #27 #28).
// - forStudent (#79 S P): view=lessons|revision|textbooks. Lessons: newest first, 20 per page, the `before` cursor
//   is a date (a page never splits a day, so nextBefore = the last day on the page; null on the last page).
//   `missed` is sent on the first page only. `isNew` is per viewer (db.materialViews).
// - markViewed (#80 S P T): 204, idempotent. Teacher previews are not recorded. Recomputes the "new
//   materials" home card and parent badge of the student concerned.
// The teacher side (#81–#85) is handlers/materialsTeacher.ts (C35): hidden material is skipped here, in
// newMaterialsCount and in the file access (handlers/files.ts).
import { endpoints } from '../../api/endpoints';
import { problem, registerMockHandler } from '../../api/transport/mockRegistry';
import type {
  AvailableSubject,
  MaterialItem,
  MaterialLessonGroup,
  MaterialSubjectGroup,
  MaterialsResponse,
  MaterialsView,
  MissedLessons,
} from '../../api/types/materials';
import { withCaller } from '../auth';
import { db, find } from '../db';
import { isEmpty } from '../scenarios';
import { MISSED_REASONS, type SeedLesson, type SeedMaterial } from '../seed/materials';
import type { SeedUser } from '../seed/types';
import { accessStudent } from './access';
import { teacherOf } from './timetable';

export const LESSONS_PER_PAGE = 20;
const VIEWS: readonly MaterialsView[] = ['lessons', 'revision', 'textbooks'];
const CONTENT_TYPES = { boardPhoto: 'image/png', pdf: 'application/pdf', slides: 'application/pdf', video: 'video/mp4' } as const;

/** `sub-<code>` (the grades seed's subjectId style). */
export const subjectIdOf = (code: string) => `sub-${code.toLowerCase()}`;
const subjectName = (code: string) => find.subject(code)?.name ?? code;
const subjectOrder = (code: string) => {
  const i = db.subjects.findIndex(s => s.code === code);
  return i < 0 ? Number.MAX_SAFE_INTEGER : i;
};

function seenBy(userId: string): Set<string> {
  return new Set(db.materialViews[userId] ?? []);
}

export function toItem(m: SeedMaterial, seen: Set<string>): MaterialItem {
  const base = { materialId: m.materialId, title: m.title, kind: m.kind, category: m.category, isNew: !seen.has(m.materialId) };
  if (m.kind === 'link') {
    return { ...base, url: m.url ?? null, fileId: null, contentType: null, sizeBytes: null, pages: null, durationSec: null };
  }
  return {
    ...base,
    url: null,
    fileId: m.fileId ?? null,
    contentType: CONTENT_TYPES[m.kind] ?? null,
    sizeBytes: m.sizeBytes ?? null,
    pages: m.pages ?? null,
    durationSec: m.durationSec ?? null,
  };
}

/** Newest day first; within a day, by period. */
const byNewest = (a: SeedLesson, b: SeedLesson) => (a.date === b.date ? a.period - b.period : a.date < b.date ? 1 : -1);

function lessonsView(studentId: string, classId: string, code: string | undefined, before: string | undefined, seen: Set<string>, empty: boolean): MaterialsResponse {
  const classMaterials = db.materials.filter(m => m.classId === classId && m.section === 'lesson' && !m.hidden);
  const lessons = db.lessons
    .filter(l => l.classId === classId && classMaterials.some(m => m.lessonId === l.lessonId))
    .sort(byNewest);
  const available = subjectsOf(lessons.map(l => l.subjectCode));
  const filtered = lessons.filter(l => (!code || l.subjectCode === code) && (!before || l.date < before));

  const page: SeedLesson[] = [];
  for (const l of filtered) {
    if (page.length >= LESSONS_PER_PAGE && l.date !== page[page.length - 1].date) {
      break;
    }
    page.push(l);
  }
  const more = filtered.length > page.length;

  const groups: MaterialLessonGroup[] = page.map(l => ({
    lessonId: l.lessonId,
    date: l.date,
    period: l.period,
    subject: subjectName(l.subjectCode),
    subjectCode: l.subjectCode,
    teacher: teacherOf(classId, l.subjectCode) ?? '',
    lesson: l.lesson,
    absent: l.absentStudentIds.includes(studentId),
    items: classMaterials.filter(m => m.lessonId === l.lessonId).map(m => toItem(m, seen)),
  }));

  const missed: MissedLessons[] = [];
  if (!before) {
    for (const l of lessons.filter(x => x.absentStudentIds.includes(studentId) && (!code || x.subjectCode === code))) {
      let day = missed.find(d => d.date === l.date);
      if (!day) {
        day = { date: l.date, reason: MISSED_REASONS[studentId]?.[l.date] ?? 'unexcused', lessons: [] };
        missed.push(day);
      }
      day.lessons.push(`${subjectName(l.subjectCode)} · ${l.lesson}`);
    }
  }

  return empty
    ? { missed: [], availableSubjects: [], groups: [], nextBefore: null, subjects: null, items: null }
    : { missed, availableSubjects: available, groups, nextBefore: more ? page[page.length - 1].date : null, subjects: null, items: null };
}

function subjectsOf(codes: string[]): AvailableSubject[] {
  return [...new Set(codes)].sort((a, b) => subjectOrder(a) - subjectOrder(b)).map(c => ({ subjectId: subjectIdOf(c), name: subjectName(c) }));
}

function revisionView(classId: string, code: string | undefined, seen: Set<string>, empty: boolean): MaterialsResponse {
  const all = db.materials.filter(m => m.classId === classId && m.section === 'revision' && !m.hidden);
  const codes = [...new Set(all.map(m => m.subjectCode))].sort((a, b) => subjectOrder(a) - subjectOrder(b));
  const subjects: MaterialSubjectGroup[] = codes
    .filter(c => !code || c === code)
    .map(c => ({
      subjectId: subjectIdOf(c),
      subject: subjectName(c),
      subjectCode: c,
      items: all.filter(m => m.subjectCode === c).map(m => toItem(m, seen)),
    }));
  const rest = { missed: null, groups: null, nextBefore: null, items: null };
  return empty ? { ...rest, availableSubjects: [], subjects: [] } : { ...rest, availableSubjects: subjectsOf(codes), subjects };
}

function textbooksView(classId: string, code: string | undefined, seen: Set<string>, empty: boolean): MaterialsResponse {
  const all = db.materials.filter(m => m.classId === classId && m.section === 'textbook' && !m.hidden);
  const rest = { missed: null, groups: null, nextBefore: null, subjects: null };
  return empty
    ? { ...rest, availableSubjects: [], items: [] }
    : {
        ...rest,
        availableSubjects: subjectsOf(all.map(m => m.subjectCode)),
        items: all.filter(m => !code || m.subjectCode === code).map(m => toItem(m, seen)),
      };
}

/** Materials of a class the user has not opened yet. */
export function newMaterialsCount(userId: string, classId: string): number {
  const seen = seenBy(userId);
  return db.materials.filter(m => m.classId === classId && !m.hidden && !seen.has(m.materialId)).length;
}

/** Keeps the home "new materials" card (student) and the parent badge + "for your child" row in step. */
function refreshNewCounts(user: SeedUser, classId: string): void {
  for (const s of db.students.filter(x => x.classId === classId)) {
    if (user.roles.includes('student') && user.studentId === s.id) {
      const card = db.studentStats[s.id]?.cards.find(c => c.type === 'newMaterials');
      if (card && 'count' in card) {
        card.count = newMaterialsCount(user.id, classId);
      }
    }
    if (user.roles.includes('parent') && accessStudent(user, s.id).ok) {
      const count = newMaterialsCount(user.id, classId);
      const badges = db.parentBadges[user.id]?.[s.id];
      if (badges) {
        badges.newMaterials = count;
      }
      const row = db.studentStats[s.id]?.forChild.find(r => r.type === 'classMaterials');
      if (row && 'count' in row) {
        row.count = count;
      }
    }
  }
}

function canSeeClass(user: SeedUser, classId: string): boolean {
  return db.students.some(s => s.classId === classId && accessStudent(user, s.id).ok);
}

export function registerMaterialsHandlers(): void {
  registerMockHandler(endpoints.materials.forStudent, req =>
    withCaller<MaterialsResponse>(req, user => {
      const access = accessStudent(user, String(req.path.studentId ?? ''));
      if (!access.ok) {
        return access.error;
      }
      const view = req.query.view as MaterialsView | undefined;
      if (!view || !VIEWS.includes(view)) {
        return problem(400, 'INVALID_FIELDS', 'view must be lessons, revision or textbooks');
      }
      const subjectId = req.query.subjectId ? String(req.query.subjectId) : undefined;
      const code = subjectId ? db.subjects.find(s => subjectIdOf(s.code) === subjectId)?.code ?? '__none__' : undefined;
      const before = req.query.before ? String(req.query.before) : undefined;
      const seen = seenBy(user.id);
      const classId = access.student.classId;
      const empty = isEmpty(req);
      switch (view) {
        case 'lessons':
          return { body: lessonsView(access.student.id, classId, code, before, seen, empty) };
        case 'revision':
          return { body: revisionView(classId, code, seen, empty) };
        default:
          return { body: textbooksView(classId, code, seen, empty) };
      }
    }),
  );

  registerMockHandler(endpoints.materials.markViewed, req =>
    withCaller(req, user => {
      const material = db.materials.find(m => m.materialId === String(req.path.materialId));
      if (!material) {
        return problem(404, 'NOT_FOUND', 'Unknown material');
      }
      const isTeacherOnly = user.roles.includes('teacher') && !user.roles.includes('student') && !user.roles.includes('parent');
      if (isTeacherOnly) {
        // Teacher previews are not recorded (spec #80).
        return { status: 204, body: undefined };
      }
      if (!canSeeClass(user, material.classId)) {
        return problem(403, 'FORBIDDEN', 'You cannot see this material');
      }
      const views = (db.materialViews[user.id] ??= []);
      if (!views.includes(material.materialId)) {
        views.push(material.materialId);
        refreshNewCounts(user, material.classId);
      }
      return { status: 204, body: undefined };
    }),
  );
}
