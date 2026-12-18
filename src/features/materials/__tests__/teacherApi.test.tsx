// C35: §6n teacher side (#81–#85) against the mock backend: the class list, post (422 field errors, a file or a link),
// update, remove, views, and that students stop seeing a hidden or removed material (spec-materials-library.md).
import { api } from '../../../api/client';
import { endpoints } from '../../../api/endpoints';
import { isAppError } from '../../../api/errors';
import { db } from '../../../mocks/db';
import { DEMO_LOGINS } from '../../../mocks/seed/people';
import { setupMockBackend, signInAs } from '../../../mocks/__testutils__/mockApi';
import { userStorage } from '../../../store/mmkv';

setupMockBackend();
beforeEach(() => userStorage.clearAll());

const CLASS = 'cls-eb9b';
const forClass = (classId = CLASS) => api.call(endpoints.materials.forClass, { path: { classId } });
const studentTitles = async () => {
  const res = await api.call(endpoints.materials.forStudent, { path: { studentId: 'stu-1041' }, query: { view: 'lessons' } });
  return res.groups!.flatMap(g => g.items).map(i => i.materialId);
};
const failure = async (p: Promise<unknown>) => {
  try {
    await p;
  } catch (e) {
    return isAppError(e) ? e : undefined;
  }
  return undefined;
};

describe('GET /classes/{id}/materials', () => {
  it('lists the teacher’s own subject only, lessons newest first, with seen counts', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    const { items } = await forClass();
    expect(items.every(m => db.materials.find(x => x.materialId === m.id)?.subjectCode === 'M')).toBe(true);
    expect(items[0]).toMatchObject({ id: 'mat-501', section: 'lesson', date: '2026-11-16', period: 2, hidden: false, totalStudents: 28 });
    expect(items.some(m => m.section === 'revision')).toBe(true);
    expect(items.find(m => m.id === 'mat-503')).toBeUndefined();
    expect(items[0].seenCount).toBeGreaterThanOrEqual(0);
    expect(items[0].seenCount).toBeLessThanOrEqual(28);
  });

  it('a student is refused, and so is a class the teacher does not teach', async () => {
    await signInAs(DEMO_LOGINS.student);
    expect((await failure(forClass()))?.status).toBe(403);
    await signInAs(DEMO_LOGINS.teacher);
    expect((await failure(forClass('cls-eb6a')))?.status).toBe(403);
  });
});

describe('POST /materials', () => {
  const link = { classId: CLASS, date: '2026-11-16', period: 2, section: 'lesson', kind: 'link', title: 'CRDP maps', url: 'https://www.crdp.org', notify: true } as const;

  it('posts a link under the lesson of that day and period (201), unseen and visible', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    const made = await api.call(endpoints.materials.create, { body: link });
    expect(made).toEqual({ id: expect.any(String), notificationStatus: 'queued' }); // notify: true
    expect((await forClass()).items.find(m => m.id === made.id)).toMatchObject({ title: 'CRDP maps', kind: 'link', section: 'lesson', lessonId: 'les-82', hidden: false, seenCount: 0, totalStudents: 28 });
  });

  it('makes the lesson when the day and period have none', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    const before = db.lessons.length;
    const made = await api.call(endpoints.materials.create, { body: { ...link, date: '2026-11-17', period: 5 } });
    expect(db.lessons).toHaveLength(before + 1);
    expect((await forClass()).items.find(m => m.id === made.id)).toMatchObject({ date: '2026-11-17', period: 5 });
  });

  it('422 puts the problems on their fields: title, url, file', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    const noTitle = await failure(api.call(endpoints.materials.create, { body: { ...link, title: ' ' } }));
    expect(noTitle?.status).toBe(422);
    expect(noTitle?.errors?.title).toBeDefined();
    const badUrl = await failure(api.call(endpoints.materials.create, { body: { ...link, url: 'crdp' } }));
    expect(badUrl?.errors?.url).toBeDefined();
    const noFile = await failure(api.call(endpoints.materials.create, { body: { ...link, kind: 'pdf', url: undefined } }));
    expect(noFile?.errors?.fileId).toBeDefined();
  });

  it('a revision or textbook material sits under no lesson', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    const made = await api.call(endpoints.materials.create, { body: { ...link, section: 'revision' } });
    expect((await forClass()).items.find(m => m.id === made.id)).toMatchObject({ section: 'revision', lessonId: null, date: null });
  });
});

describe('PATCH / DELETE /materials/{id}', () => {
  it('hide removes it from the student feeds (and the “new” count); show brings it back', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    await api.call(endpoints.materials.update, { path: { materialId: 'mat-501' }, body: { hidden: true } });
    await signInAs(DEMO_LOGINS.student);
    expect(await studentTitles()).not.toContain('mat-501');
    await signInAs(DEMO_LOGINS.teacher);
    expect((await forClass()).items.find(m => m.id === 'mat-501')?.hidden).toBe(true);
    await api.call(endpoints.materials.update, { path: { materialId: 'mat-501' }, body: { hidden: false } });
    await signInAs(DEMO_LOGINS.student);
    expect(await studentTitles()).toContain('mat-501');
  });

  it('rename, move to Revision (drops the lesson), 422 for an empty title, 400 for nothing to change', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    const renamed = await api.call(endpoints.materials.update, { path: { materialId: 'mat-502' }, body: { title: ' Exercises ' } });
    expect(renamed).toEqual({ id: 'mat-502', title: 'Exercises', section: 'lesson', hidden: false });
    const moved = await api.call(endpoints.materials.update, { path: { materialId: 'mat-502' }, body: { section: 'revision' } });
    expect(moved).toMatchObject({ id: 'mat-502', section: 'revision' });
    expect((await forClass()).items.find(m => m.id === 'mat-502')).toMatchObject({ lessonId: null });
    expect((await failure(api.call(endpoints.materials.update, { path: { materialId: 'mat-502' }, body: { title: '' } })))?.status).toBe(422);
    expect((await failure(api.call(endpoints.materials.update, { path: { materialId: 'mat-502' }, body: {} })))?.status).toBe(400);
  });

  it('delete: 204, gone for teacher and student; 404 the second time', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    await api.call(endpoints.materials.remove, { path: { materialId: 'mat-502' } });
    expect((await forClass()).items.some(m => m.id === 'mat-502')).toBe(false);
    expect((await failure(api.call(endpoints.materials.remove, { path: { materialId: 'mat-502' } })))?.status).toBe(404);
    await signInAs(DEMO_LOGINS.student);
    expect(await studentTitles()).not.toContain('mat-502');
  });

  it('a hidden material’s file stays closed to students', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    await api.call(endpoints.materials.update, { path: { materialId: 'mat-501' }, body: { hidden: true } });
    await signInAs(DEMO_LOGINS.student);
    const err = await failure(api.call(endpoints.files.get, { path: { fileId: 'fil-501' } }));
    expect(err?.status).toBe(403);
  });
});

describe('GET /materials/{id}/views', () => {
  it('counts students only, in roster order, with a time for the ones who saw it', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    const views = await api.call(endpoints.materials.views, { path: { materialId: 'mat-501' } });
    expect(views.totalStudents).toBe(28);
    expect(views.students).toHaveLength(28);
    expect(views.seenCount).toBe(views.students.filter(s => s.seen).length);
    expect(views.students.every(s => (s.seen ? !!s.firstSeenAt : s.firstSeenAt === null))).toBe(true);
  });

  it('a new material starts unseen; a student opening it makes one seen', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    const made = await api.call(endpoints.materials.create, {
      body: { classId: CLASS, date: '2026-11-16', period: 2, section: 'lesson', kind: 'link', title: 'Fresh', url: 'https://example.org', notify: false },
    });
    expect((await api.call(endpoints.materials.views, { path: { materialId: made.id } })).seenCount).toBe(0);
    await signInAs(DEMO_LOGINS.student);
    await api.call(endpoints.materials.markViewed, { path: { materialId: made.id } });
    await signInAs(DEMO_LOGINS.teacher);
    const after = await api.call(endpoints.materials.views, { path: { materialId: made.id } });
    expect(after.seenCount).toBe(1);
    expect(after.students.find(s => s.studentId === 'stu-1041')?.seen).toBe(true);
  });
});
