// C18: §6n materials + library hooks and handlers against the mock backend (spec #79 #80 #86, spec-screens #27–#29).
import { act } from '@testing-library/react-native';
import { onlineManager } from '@tanstack/react-query';
import { api } from '../../../api/client';
import { endpoints } from '../../../api/endpoints';
import { getFileUrl } from '../../../api/files';
import { db } from '../../../mocks/db';
import { DEMO_LOGINS } from '../../../mocks/seed/people';
import { renderHook, setupMockBackend, signInAs, waitFor } from '../../../mocks/__testutils__/mockApi';
import { setMockScenario } from '../../../mocks/scenarios';
import { userStorage } from '../../../store/mmkv';
import { pendingViews } from '../../../store/pendingViews';
import { useLibrary } from '../../library/api';
import { flushPendingViews, itemsInOrder, mergePages, useMarkViewed, useMaterials } from '../api';

setupMockBackend();

beforeEach(() => {
  userStorage.clearAll();
  onlineManager.setOnline(true);
});

const forStudent = (query: { view: 'lessons' | 'revision' | 'textbooks'; subjectId?: string; before?: string }, studentId = 'stu-1041') =>
  api.call(endpoints.materials.forStudent, { path: { studentId }, query });

describe('GET /students/{id}/materials', () => {
  it('lessons: newest first, the prototype lessons, the missed-class card, 20 per page', async () => {
    await signInAs(DEMO_LOGINS.student);
    const page = await forStudent({ view: 'lessons' });
    expect(page.groups![0]).toMatchObject({
      lessonId: 'les-82',
      date: '2026-11-16',
      period: 2,
      subject: 'Mathematics',
      subjectCode: 'M',
      teacher: 'Ms. Khoury',
      lesson: 'Ch.4 Thales’ theorem — converse',
      absent: false,
    });
    expect(page.groups![0].items[0]).toEqual({
      materialId: 'mat-501',
      fileId: 'fil-501',
      title: 'Board — converse of Thales',
      kind: 'boardPhoto',
      category: 'lesson',
      contentType: 'image/png',
      sizeBytes: 412000,
      pages: null,
      durationSec: null,
      url: null,
      isNew: true,
    });
    // A link has a url and null file fields (spec #27 example, ADR-027).
    const link = page.groups!.flatMap(g => g.items).find(i => i.kind === 'link');
    expect(link).toEqual({ materialId: 'mat-520', title: 'CRDP interactive map', kind: 'link', category: 'lesson', url: 'https://www.crdp.org/maps', isNew: false, fileId: null, contentType: null, sizeBytes: null, pages: null, durationSec: null });
    expect(page.missed).toEqual([
      {
        date: '2026-11-06',
        reason: 'excused',
        lessons: ['Mathematics · Ch.3 Radicals — simplifying', 'Arabic · نص «الأرز»', 'English · Reading — “My Lebanon”'],
      },
    ]);
    expect(page.groups!.filter(g => g.absent).map(g => g.lessonId)).toEqual(['les-62', 'les-63', 'les-64']);
    expect(page.groups!.length).toBeGreaterThanOrEqual(20);
    expect(page.nextBefore).toBe(page.groups![page.groups!.length - 1].date);
    expect(page.availableSubjects!.map(s => s.subjectId)).toEqual(['sub-m', 'sub-ar', 'sub-fr', 'sub-en', 'sub-ph', 'sub-bi', 'sub-hi']);
  });

  it('the before cursor gives the older lessons without repeating a day, then null', async () => {
    await signInAs(DEMO_LOGINS.student);
    const first = await forStudent({ view: 'lessons' });
    const second = await forStudent({ view: 'lessons', before: first.nextBefore! });
    expect(second.missed).toEqual([]);
    expect(second.groups!.length).toBeGreaterThan(0);
    expect(second.groups!.every(g => g.date < first.nextBefore!)).toBe(true);
    expect(second.nextBefore).toBeNull();
    const ids = [...first.groups!, ...second.groups!].map(g => g.lessonId);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toHaveLength(24);
  });

  it('subject filter, revision groups and textbooks', async () => {
    await signInAs(DEMO_LOGINS.student);
    const maths = await forStudent({ view: 'lessons', subjectId: 'sub-m' });
    expect(new Set(maths.groups!.map(g => g.subjectCode))).toEqual(new Set(['M']));
    expect(maths.missed![0].lessons).toEqual(['Mathematics · Ch.3 Radicals — simplifying']);

    const revision = await forStudent({ view: 'revision' });
    expect(revision.subjects!.map(s => [s.subjectId, s.items.length])).toEqual([
      ['sub-m', 4],
      ['sub-ar', 1],
      ['sub-fr', 2],
      ['sub-en', 2],
      ['sub-ph', 2],
      ['sub-bi', 2],
      ['sub-hi', 1],
    ]);
    expect(revision.subjects![0].items[0]).toMatchObject({ category: 'pastPaper', kind: 'pdf', pages: 4, sizeBytes: 610000 });

    const books = await forStudent({ view: 'textbooks', subjectId: 'sub-fr' });
    expect(books.items!.map(i => i.title)).toEqual(['Français EB9 — manuel CRDP']);
    expect(books.availableSubjects).toHaveLength(7);
  });

  it('400 without a valid view, 403 NOT_LINKED, empty scenario', async () => {
    await signInAs(DEMO_LOGINS.student);
    await expect(api.call(endpoints.materials.forStudent, { path: { studentId: 'stu-1041' }, query: { view: 'all' as 'lessons' } })).rejects.toMatchObject({ status: 400 });
    await expect(forStudent({ view: 'lessons' }, 'stu-3188')).rejects.toMatchObject({ status: 403, code: 'NOT_LINKED' });
    setMockScenario('empty');
    expect(await forStudent({ view: 'lessons' })).toEqual({ missed: [], availableSubjects: [], groups: [], nextBefore: null, subjects: null, items: null });
  });

  it('parents see a child’s materials with their own “new” state', async () => {
    await signInAs(DEMO_LOGINS.parent);
    const maya = await forStudent({ view: 'lessons' }, 'stu-3188');
    expect(maya.groups!.flatMap(g => g.items).filter(i => i.isNew).map(i => i.materialId)).toEqual(['mat-601']);
  });
});

describe('POST /materials/{id}/views', () => {
  it('204, idempotent, clears isNew for this viewer only and updates the home card', async () => {
    await signInAs(DEMO_LOGINS.student);
    await api.call(endpoints.materials.markViewed, { path: { materialId: 'mat-501' } });
    await api.call(endpoints.materials.markViewed, { path: { materialId: 'mat-501' } });
    expect(db.materialViews['u-1041'].filter(id => id === 'mat-501')).toHaveLength(1);
    const card = db.studentStats['stu-1041'].cards.find(c => c.type === 'newMaterials');
    expect(card).toMatchObject({ count: 2 });
    const page = await forStudent({ view: 'lessons' });
    expect(page.groups![0].items[0].isNew).toBe(false);

    await signInAs(DEMO_LOGINS.parent);
    const parentView = await forStudent({ view: 'lessons' });
    expect(parentView.groups![0].items[0].isNew).toBe(true);
    await api.call(endpoints.materials.markViewed, { path: { materialId: 'mat-501' } });
    expect(db.parentBadges['u-201']['stu-1041'].newMaterials).toBe(2);
  });

  it('404 unknown, 403 for another class, teacher previews not recorded', async () => {
    await signInAs(DEMO_LOGINS.student);
    await expect(api.call(endpoints.materials.markViewed, { path: { materialId: 'mat-x' } })).rejects.toMatchObject({ status: 404 });
    await expect(api.call(endpoints.materials.markViewed, { path: { materialId: 'mat-601' } })).rejects.toMatchObject({ status: 403 });
    await signInAs(DEMO_LOGINS.teacher);
    await api.call(endpoints.materials.markViewed, { path: { materialId: 'mat-501' } });
    expect(Object.keys(db.materialViews)).not.toContain('u-300');
  });
});

describe('material files', () => {
  it('the class may open them (board PNG, demo PDF data URIs); another class may not', async () => {
    await signInAs(DEMO_LOGINS.student);
    const board = await getFileUrl('fil-501');
    expect(board).toMatchObject({ contentType: 'image/png' });
    expect(board.url.startsWith('data:image/png;base64,')).toBe(true);
    const pdf = await getFileUrl('fil-502', { force: true });
    expect(pdf.url.startsWith('data:application/pdf;base64,')).toBe(true);
    const decode = (globalThis as unknown as { atob: (s: string) => string }).atob; // Node's, in Jest
    expect(decode(pdf.url.split(',')[1])).toContain('/Count 2');
    await expect(getFileUrl('fil-601')).rejects.toMatchObject({ status: 403 });
  });
});

describe('useMaterials', () => {
  it('pages with the cursor and merges the pages', async () => {
    await signInAs(DEMO_LOGINS.student);
    const h = await renderHook(() => useMaterials('stu-1041', 'lessons'));
    await waitFor(() => expect(h.current().isSuccess).toBe(true));
    expect(h.current().hasNextPage).toBe(true);
    await act(async () => {
      await h.current().fetchNextPage();
    });
    await waitFor(() => expect(h.current().data?.pages).toHaveLength(2));
    expect(h.current().hasNextPage).toBe(false);
    const merged = mergePages(h.current().data)!;
    expect(merged.groups).toHaveLength(24);
    expect(merged.missed).toHaveLength(1);
    expect(itemsInOrder(merged)[0].materialId).toBe('mat-501');
  });

  it('revision and textbooks have no next page', async () => {
    await signInAs(DEMO_LOGINS.student);
    const h = await renderHook(() => useMaterials('stu-1041', 'textbooks'));
    await waitFor(() => expect(h.current().isSuccess).toBe(true));
    expect(h.current().hasNextPage).toBe(false);
    expect(itemsInOrder(mergePages(h.current().data))).toHaveLength(7);
  });
});

describe('useMarkViewed', () => {
  it('clears the dot in the cache at once and records the view', async () => {
    await signInAs(DEMO_LOGINS.student);
    const h = await renderHook(() => ({ feed: useMaterials('stu-1041', 'lessons'), mark: useMarkViewed() }));
    await waitFor(() => expect(h.current().feed.isSuccess).toBe(true));
    // Read `data` first: the hook result only re-renders for the properties already read (TanStack tracking).
    expect(mergePages(h.current().feed.data)!.groups![0].items[0].isNew).toBe(true);
    await act(async () => {
      h.current().mark('mat-501');
    });
    await waitFor(() => expect(mergePages(h.current().feed.data)!.groups![0].items[0].isNew).toBe(false));
    await waitFor(() => expect(db.materialViews['u-1041']).toContain('mat-501'));
  });

  it('offline: queued, then flushed when back online', async () => {
    await signInAs(DEMO_LOGINS.student);
    const h = await renderHook(() => useMarkViewed());
    onlineManager.setOnline(false);
    await act(async () => {
      h.current()('mat-502');
    });
    expect(pendingViews.list()).toEqual(['mat-502']);
    expect(db.materialViews['u-1041']).not.toContain('mat-502');
    onlineManager.setOnline(true);
    expect(await flushPendingViews()).toBe(1);
    expect(pendingViews.list()).toEqual([]);
    expect(db.materialViews['u-1041']).toContain('mat-502');
  });
});

describe('library', () => {
  it('student shelf: digital books only', async () => {
    await signInAs(DEMO_LOGINS.student);
    const h = await renderHook(() => useLibrary('stu-1041'));
    await waitFor(() => expect(h.current().isSuccess).toBe(true));
    expect(h.current().data).toEqual({
      digital: [
        { bookId: 'bk-3', title: 'Mathematics EB9', author: 'CRDP · official textbook', fileId: 'fil-bk-3' },
        { bookId: 'bk-5', title: 'الأيام', author: 'Taha Hussein', fileId: 'fil-bk-5' },
        { bookId: 'bk-7', title: 'Le Petit Prince', author: 'Antoine de Saint-Exupéry', fileId: 'fil-bk-7' },
      ],
    });
    expect((await getFileUrl('fil-bk-7')).contentType).toBe('application/pdf');
  });

  it('403 for parents, empty scenario', async () => {
    await signInAs(DEMO_LOGINS.parent);
    await expect(api.call(endpoints.library.forStudent, { path: { studentId: 'stu-1041' } })).rejects.toMatchObject({ status: 403 });
    await signInAs(DEMO_LOGINS.student);
    setMockScenario('empty');
    expect(await api.call(endpoints.library.forStudent, { path: { studentId: 'stu-1041' } })).toEqual({ digital: [] });
  });
});
