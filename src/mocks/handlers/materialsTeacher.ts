// §6n Class-materials handlers, teacher side (spec-materials-library.md #81–#85, spec-screens #27 #67 #68 #69; C35).
// Teachers of the class only (403 CLASS_NOT_ASSIGNED). Everything lives in `db.materials`, so a post, a hide or a
// delete shows up on the student and parent side at once (handlers/materials.ts skips hidden material).
// - forClass: all three sections, newest lesson first; `seenCount` counts students only (a teacher preview is not sent).
// - create: a file (`fileId`, uploaded first as purpose=material) or a link (`url`), title ≤ 120. 422 field errors.
//   The file is opened to the class (`classIds`). A lesson material finds the lesson of that date and period, or makes one.
// - update: any of {title, section, hidden}. Moving to Revision drops the lesson. 404 for an unknown material.
// - remove: 204; the file stays in the store but loses its class.
// - views: roster order. Students with an account use their real views; the rest of a seeded class are derived
//   from a stable hash (about 3 in 4 have opened a seeded material), and a new material starts unseen.
// Error codes are ours (ADR-043): CLASS_NOT_ASSIGNED.
import { endpoints } from '../../api/endpoints';
import { problem, registerMockHandler, type MockResult } from '../../api/transport/mockRegistry';
import {
  MATERIAL_TITLE_MAX,
  type ClassMaterial,
  type ClassMaterialsResponse,
  type CreateMaterialRequest,
  type CreateMaterialResponse,
  type MaterialSection,
  type MaterialViewsResponse,
  type UpdateMaterialRequest,
  type UpdateMaterialResponse,
} from '../../api/types/materials';
import { withCaller } from '../auth';
import { mockClock } from '../clock';
import { db, find, nextId } from '../db';
import { isEmpty } from '../scenarios';
import type { SeedMaterial } from '../seed/materials';
import type { SeedUser } from '../seed/types';

const SECTIONS: readonly MaterialSection[] = ['lesson', 'revision', 'textbook'];
const KINDS = ['boardPhoto', 'pdf', 'slides', 'video', 'link'] as const;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 86_400_000;

function ownClass(user: SeedUser, classId: string): { subjectCode: string } | { error: MockResult<never> } {
  if (!user.roles.includes('teacher')) {
    return { error: problem(403, 'FORBIDDEN', 'Teachers only') };
  }
  if (!find.class(classId)) {
    return { error: problem(404, 'NOT_FOUND', 'Unknown class') };
  }
  const a = db.teachingAssignments.find(x => x.teacherId === user.id && x.classId === classId);
  return a ? { subjectCode: a.subjectCode } : { error: problem(403, 'CLASS_NOT_ASSIGNED', 'You do not teach this class') };
}

function ownMaterial(user: SeedUser, materialId: string): { m: SeedMaterial } | { error: MockResult<never> } {
  const m = db.materials.find(x => x.materialId === materialId);
  if (!m) {
    return { error: problem(404, 'NOT_FOUND', 'Material not found') };
  }
  const own = ownClass(user, m.classId);
  return 'error' in own ? { error: own.error } : { m };
}

function hash(text: string): number {
  let h = 7;
  for (let i = 0; i < text.length; i += 1) {
    h = (h * 31 + text.charCodeAt(i)) % 4_294_967_296;
  }
  return h;
}

/** Who has opened a material, in roster order. */
function viewsOf(m: SeedMaterial): MaterialViewsResponse['students'] {
  const now = mockClock.now().getTime();
  const seeded = !m.materialId.startsWith('mat-t');
  return (db.rosters[m.classId] ?? []).map(r => {
    const account = db.users.find(u => u.studentId === r.studentId);
    const real = !!account && (db.materialViews[account.id] ?? []).includes(m.materialId);
    const derived = seeded && (hash(`${m.materialId}:${r.studentId}`) % 4 !== 0 || real);
    const seen = real || derived;
    const ago = ((hash(`${r.studentId}:${m.materialId}`) % 70) + 5) * 60_000 + (hash(r.studentId) % 3) * DAY_MS;
    return {
      studentId: r.studentId,
      name: r.fullName,
      seen,
      firstSeenAt: seen ? new Date(now - ago).toISOString() : null,
    };
  });
}

function toClassMaterial(m: SeedMaterial): ClassMaterial {
  const lesson = m.lessonId ? db.lessons.find(l => l.lessonId === m.lessonId) : undefined;
  const students = viewsOf(m);
  return {
    id: m.materialId,
    title: m.title,
    kind: m.kind,
    section: m.section,
    lessonId: m.lessonId ?? null,
    date: lesson?.date ?? null,
    period: lesson?.period ?? null,
    fileId: m.fileId ?? null,
    url: m.url ?? null,
    hidden: m.hidden === true,
    seenCount: students.filter(s => s.seen).length,
    totalStudents: students.length,
  };
}

/** Newest lesson first; then revision; then textbooks. */
function byShelf(a: ClassMaterial, b: ClassMaterial): number {
  const rank = (m: ClassMaterial) => SECTIONS.indexOf(m.section);
  if (a.section !== b.section) {
    return rank(a) - rank(b);
  }
  const ad = `${a.date ?? ''}${String(a.period ?? 0).padStart(2, '0')}`;
  const bd = `${b.date ?? ''}${String(b.period ?? 0).padStart(2, '0')}`;
  return ad === bd ? 0 : ad < bd ? 1 : -1;
}

export function registerTeacherMaterialsHandlers(): void {
  registerMockHandler(endpoints.materials.forClass, req =>
    withCaller<ClassMaterialsResponse>(req, user => {
      const classId = String(req.path.classId);
      const own = ownClass(user, classId);
      if ('error' in own) {
        return own.error;
      }
      if (isEmpty(req)) {
        return { body: { items: [] } };
      }
      return {
        body: {
          items: db.materials
            .filter(m => m.classId === classId && m.subjectCode === own.subjectCode)
            .map(toClassMaterial)
            .sort(byShelf),
        },
      };
    }),
  );

  registerMockHandler(endpoints.materials.create, req =>
    withCaller<CreateMaterialResponse>(req, user => {
      const body = (req.body ?? {}) as Partial<CreateMaterialRequest>;
      const own = ownClass(user, String(body.classId ?? ''));
      if ('error' in own) {
        return own.error;
      }
      const classId = String(body.classId);
      const errors: Record<string, string[]> = {};
      const title = (body.title ?? '').trim();
      if (!title || title.length > MATERIAL_TITLE_MAX) {
        errors.title = ['REQUIRED'];
      }
      if (!body.kind || !KINDS.includes(body.kind)) {
        errors.kind = ['INVALID'];
      }
      if (!body.section || !SECTIONS.includes(body.section)) {
        errors.section = ['INVALID'];
      }
      if (body.kind === 'link') {
        if (!body.url || !/^https?:\/\/\S+$/i.test(body.url.trim())) {
          errors.url = ['INVALID'];
        }
      } else if (!body.fileId || !db.files.some(f => f.fileId === body.fileId)) {
        errors.fileId = ['REQUIRED'];
      }
      if (body.section === 'lesson' && (!body.date || !DATE_RE.test(body.date) || !body.period || body.period < 1)) {
        errors.date = ['REQUIRED'];
      }
      if (Object.keys(errors).length) {
        return problem(422, 'INVALID_FIELDS', 'Check the form', errors);
      }
      let lessonId: string | undefined;
      if (body.section === 'lesson') {
        const existing = db.lessons.find(
          l => l.classId === classId && l.date === body.date && l.period === body.period && l.subjectCode === own.subjectCode,
        );
        lessonId = existing?.lessonId;
        if (!existing) {
          lessonId = nextId('les');
          db.lessons.push({
            lessonId,
            classId,
            date: String(body.date),
            period: Number(body.period),
            subjectCode: own.subjectCode,
            lesson: title,
            absentStudentIds: [],
          });
        }
      }
      const file = body.fileId ? db.files.find(f => f.fileId === body.fileId) : undefined;
      if (file) {
        file.classIds = [...new Set([...(file.classIds ?? []), classId])];
      }
      const m: SeedMaterial = {
        materialId: nextId('mat-t'),
        classId,
        section: body.section as MaterialSection,
        lessonId,
        subjectCode: own.subjectCode,
        title,
        kind: body.kind as SeedMaterial['kind'],
        category: body.category ?? (body.section === 'textbook' ? 'textbook' : body.section === 'revision' ? 'studyResource' : 'lesson'),
        fileId: body.kind === 'link' ? undefined : body.fileId,
        sizeBytes: file?.sizeBytes,
        url: body.kind === 'link' ? body.url?.trim() : undefined,
      };
      db.materials.push(m);
      return { status: 201, body: { id: m.materialId, notificationStatus: body.notify ? 'queued' : 'none' } };
    }),
  );

  registerMockHandler(endpoints.materials.update, req =>
    withCaller<UpdateMaterialResponse>(req, user => {
      const own = ownMaterial(user, String(req.path.materialId));
      if ('error' in own) {
        return own.error;
      }
      const { m } = own;
      const body = (req.body ?? {}) as UpdateMaterialRequest;
      const errors: Record<string, string[]> = {};
      if (body.title !== undefined && (!body.title.trim() || body.title.trim().length > MATERIAL_TITLE_MAX)) {
        errors.title = ['REQUIRED'];
      }
      if (body.section !== undefined && !SECTIONS.includes(body.section)) {
        errors.section = ['INVALID'];
      }
      if (body.section === 'lesson' && !m.lessonId) {
        errors.section = ['INVALID'];
      }
      if (body.title === undefined && body.section === undefined && body.hidden === undefined) {
        return problem(400, 'INVALID_FIELDS', 'Nothing to change');
      }
      if (Object.keys(errors).length) {
        return problem(422, 'INVALID_FIELDS', 'Check the form', errors);
      }
      if (body.title !== undefined) {
        m.title = body.title.trim();
      }
      if (body.section !== undefined && body.section !== m.section) {
        m.section = body.section;
        if (body.section !== 'lesson') {
          // Revision and textbooks sit under no lesson.
          m.lessonId = undefined;
        }
      }
      if (body.hidden !== undefined) {
        m.hidden = body.hidden;
      }
      return { body: { id: m.materialId, title: m.title, section: m.section, hidden: !!m.hidden } };
    }),
  );

  registerMockHandler(endpoints.materials.remove, req =>
    withCaller(req, user => {
      const own = ownMaterial(user, String(req.path.materialId));
      if ('error' in own) {
        return own.error;
      }
      db.materials.splice(db.materials.indexOf(own.m), 1);
      const file = own.m.fileId ? db.files.find(f => f.fileId === own.m.fileId) : undefined;
      if (file) {
        file.classIds = (file.classIds ?? []).filter(id => id !== own.m.classId);
      }
      return { status: 204, body: undefined };
    }),
  );

  registerMockHandler(endpoints.materials.views, req =>
    withCaller<MaterialViewsResponse>(req, user => {
      const own = ownMaterial(user, String(req.path.materialId));
      if ('error' in own) {
        return own.error;
      }
      const students = isEmpty(req) ? [] : viewsOf(own.m);
      return {
        body: { seenCount: students.filter(s => s.seen).length, totalStudents: students.length, students },
      };
    }),
  );
}
