// C07: §6b hooks against the mock backend, per role (spec-config-me.md #8–#14).
import { act } from 'react-test-renderer';
import { ROLE_ACCENT } from '../../../mocks/seed/cms';
import { DEMO_LOGINS, STUDENTS } from '../../../mocks/seed/people';
import { db } from '../../../mocks/db';
import { configureApi } from '../../../api/client';
import { setMockScenario } from '../../../mocks/scenarios';
import { createMmkvEtagStore } from '../../../store/etagStoreMmkv';
import { userStorage } from '../../../store/mmkv';
import { renderHook, signInAs, setupMockBackend, waitFor } from '../../../mocks/__testutils__/mockApi';
import {
  useBadges,
  useChildren,
  useCmsConfig,
  usePreferences,
  useProfile,
  useUpdatePreferences,
  useUpdateProfile,
} from '../api';

setupMockBackend();

describe('useCmsConfig cache (C08)', () => {
  it('a restart shows the saved config at once (offline too) and still revalidates', async () => {
    configureApi({ etagStore: createMmkvEtagStore() });
    await signInAs(DEMO_LOGINS.student);
    await settled(() => useCmsConfig('student', 'en'));

    // New process: empty query cache, the server unreachable.
    setMockScenario('offline');
    const h = await renderHook(() => useCmsConfig('student', 'en'));
    expect(h.current().data?.sidebar.length).toBeGreaterThan(0);
    expect(h.current().isStale).toBe(true);
    userStorage.clearAll();
  });
});

async function settled<T extends { isSuccess: boolean; isError: boolean }>(hook: () => T) {
  const h = await renderHook(hook);
  await waitFor(() => expect(h.current().isSuccess || h.current().isError).toBe(true));
  return h;
}

describe('useCmsConfig', () => {
  it('student EN: terms, settings, 4×2 quick access, grouped drawer with badge keys', async () => {
    await signInAs(DEMO_LOGINS.student);
    const h = await settled(() => useCmsConfig('student', 'en'));
    const cms = h.current().data!;
    expect(cms).toMatchObject({
      cmsVersion: 42,
      direction: 'ltr',
      academicConfig: { academicYear: '2026-2027', activeTermId: 'term-1' },
      settings: { rankVisibleToStudents: false },
      theme: { accentColor: ROLE_ACCENT.student },
      links: { privacyPolicy: expect.any(String) },
    });
    expect(cms.academicConfig.terms![0]).toEqual({
      termId: 'term-1',
      number: 1,
      label: '1st term',
      startDate: '2026-09-14',
      endDate: '2026-12-18',
      gradesDueAt: '2026-12-04T13:00:00Z',
      reportCardReleaseAt: '2026-12-11',
      isLocked: false,
    });
    expect(cms.quickAccess).toMatchObject({ columns: 4, rowsPerPage: 2 });
    expect(cms.quickAccess.items).toHaveLength(14);
    expect(cms.quickAccess.items[1]).toEqual({ key: 'agenda', icon: 'notebook-tabs', label: 'Agenda', sortOrder: 2, isEnabled: true, badgeKey: 'agenda' });
    expect(cms.quickAccess.items[0]).toHaveProperty('badgeKey', null);
    expect(cms.sidebar.map(g => g.key)).toEqual(['main', 'academics', 'communication', 'schoolLife', 'account']);
    expect(cms.sidebar[0]).toHaveProperty('label', null);
  });

  it('parent AR is RTL and translated; teacher has Messages, School news and Notifications', async () => {
    await signInAs(DEMO_LOGINS.parent);
    const p = await settled(() => useCmsConfig('parent', 'ar'));
    expect(p.current().data!.direction).toBe('rtl');
    expect(p.current().data!.sidebar[1].label).toBe('الدراسة');
    expect(p.current().data!.academicConfig.terms![0].label).toBe('الفصل الأول');
    expect(p.current().data!.quickAccess.items).toHaveLength(15);

    const t = await settled(() => useCmsConfig('teacher', 'fr'));
    const keys = t.current().data!.sidebar.flatMap(g => g.items.map(i => i.key));
    expect(keys).toEqual(expect.arrayContaining(['messages', 'news', 'notifications']));
    expect(keys).not.toContain('inbox');
    expect(t.current().data!.quickAccess.items).toHaveLength(16);
  });
});

describe('useBadges', () => {
  it('student, parent (per child) and teacher shapes', async () => {
    await signInAs(DEMO_LOGINS.student);
    expect((await settled(() => useBadges())).current().data).toEqual({ agenda: 1, notifications: 2, messages: 1 });

    await signInAs(DEMO_LOGINS.parent);
    const omar = await settled(() => useBadges('stu-1041'));
    expect(omar.current().data).toEqual({
      notifications: 3,
      // Since C20 the mock derives `messages` from the threads' unread counts (ADR-028).
      messages: 1,
      agendaUnsigned: 1, // Fri 13 Nov; today is not counted (C24)
      missingHomework: 1,
      newMaterials: 3,
      pendingSlips: 2, // counted from the slips (C26)
      unackedReportCards: 1,
      unackedConductNotes: 2,
    });

    await signInAs(DEMO_LOGINS.teacher);
    expect((await settled(() => useBadges())).current().data).toEqual({
      notifications: 2,
      messages: 0,
      reportCardsPending: 3,
      agendaUnsigned: 7,
      lessonLogMissing: 1,
      toGrade: 28,
    });
  });

  it('403 NOT_LINKED for a student the parent is not linked to', async () => {
    await signInAs(DEMO_LOGINS.parent);
    const h = await settled(() => useBadges('stu-9999'));
    expect(h.current().error).toMatchObject({ status: 403, code: 'NOT_LINKED' });
  });
});

describe('profile', () => {
  it('children only for parents (omitted otherwise)', async () => {
    await signInAs(DEMO_LOGINS.parent);
    const p = await settled(() => useProfile());
    expect(p.current().data).toEqual({
      userId: 'u-201',
      fullName: 'Fadi Haddad',
      displayName: 'Mr. Fadi Haddad',
      email: 'haddad.family@gmail.com',
      phone: '+9613445908',
      roles: ['parent'],
      schoolName: 'Al-Arz School',
      children: [
        { studentId: 'stu-1041', fullName: 'Omar Haddad', className: 'EB9 B' },
        { studentId: 'stu-3188', fullName: 'Maya Haddad', className: 'EB6 A' },
      ],
    });

    await signInAs(DEMO_LOGINS.student);
    const s = await settled(() => useProfile());
    expect(s.current().data).toHaveProperty('children', null);
  });

  it('PATCH phone normalises to E.164 and updates the cache; name/email → 403; bad phone → 400', async () => {
    await signInAs(DEMO_LOGINS.student);
    const h = await renderHook(() => ({ profile: useProfile(), update: useUpdateProfile() }));
    await waitFor(() => expect(h.current().profile.isSuccess).toBe(true));
    await act(async () => {
      await expect(h.current().update.mutateAsync({ phone: '+961 70 204 999' })).resolves.toEqual({
        fullName: 'Omar Haddad',
        email: 'o.haddad@alarz.edu.lb',
        phone: '+96170204999',
      });
    });
    await waitFor(() => expect(h.current().profile.data?.phone).toBe('+96170204999'));
    expect(db.users.find(u => u.id === 'u-1041')?.phone).toBe('+96170204999');

    await act(async () => {
      await expect(h.current().update.mutateAsync({ phone: '+96170000000', email: 'x@y.z' } as never)).rejects.toMatchObject({
        status: 403,
        code: 'FIELD_MANAGED_BY_SCHOOL',
      });
      await expect(h.current().update.mutateAsync({ phone: '070 204' })).rejects.toMatchObject({ status: 400 });
    });
  });
});

describe('preferences', () => {
  it('role key sets, merge patch, 400 for a key of another role (rolled back)', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    const h = await renderHook(() => ({ prefs: usePreferences(), update: useUpdatePreferences() }));
    await waitFor(() => expect(h.current().prefs.isSuccess).toBe(true));
    expect(Object.keys(h.current().prefs.data!.notify).sort()).toEqual(['announcements', 'email', 'messages', 'push', 'submissions']);

    await act(async () => {
      await h.current().update.mutateAsync({ notify: { submissions: false } });
    });
    await waitFor(() => expect(h.current().prefs.data!.notify.submissions).toBe(false));
    expect(h.current().prefs.data!.notify.push).toBe(true);

    await act(async () => {
      await expect(h.current().update.mutateAsync({ notify: { grades: false } })).rejects.toMatchObject({ status: 400 });
    });
    await waitFor(() => expect(h.current().prefs.data!.notify).not.toHaveProperty('grades'));
  });
});

describe('two switches in quick succession (C21)', () => {
  it('both keep their new value; a failed one rolls back only itself', async () => {
    await signInAs(DEMO_LOGINS.student);
    const h = await renderHook(() => ({ prefs: usePreferences(), first: useUpdatePreferences(), second: useUpdatePreferences() }));
    await waitFor(() => expect(h.current().prefs.isSuccess).toBe(true));
    const before = h.current().prefs.data!.notify;
    await act(async () => {
      await Promise.all([
        h.current().first.mutateAsync({ notify: { push: !before.push } }),
        h.current().second.mutateAsync({ notify: { email: !before.email } }),
      ]);
    });
    await waitFor(() => expect(h.current().prefs.data!.notify).toEqual({ ...before, push: !before.push, email: !before.email }));

    await act(async () => {
      await Promise.allSettled([
        h.current().first.mutateAsync({ notify: { fees: false } }), // not a student key: 400
        h.current().second.mutateAsync({ notify: { grades: !before.grades } }),
      ]);
    });
    await waitFor(() =>
      expect(h.current().prefs.data!.notify).toEqual({ ...before, push: !before.push, email: !before.email, grades: !before.grades }),
    );
  });
});

describe('a teacher who is also a parent', () => {
  beforeEach(() => {
    const khoury = db.users.find(u => u.id === 'u-301')!;
    khoury.roles = ['teacher', 'parent'];
    db.guardianLinks.push({ parentUserId: 'u-301', studentId: 'stu-3188', relationship: 'guardian', isPrimary: true });
  });

  it('gets per-child parent badges with ?studentId= and teacher badges without', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    expect((await settled(() => useBadges())).current().data).toHaveProperty('toGrade');
    expect((await settled(() => useBadges('stu-3188'))).current().data).toHaveProperty('agendaUnsigned');
  });

  it('may set parent-only preference keys', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    const h = await renderHook(() => useUpdatePreferences());
    await act(async () => {
      await expect(h.current().mutateAsync({ notify: { fees: false, submissions: false } })).resolves.toMatchObject({
        notify: { fees: false, submissions: false },
      });
    });
  });
});

describe('useChildren', () => {
  it('parent: both children with the primary flag; other roles 403', async () => {
    await signInAs(DEMO_LOGINS.parent);
    const h = await settled(() => useChildren());
    expect(h.current().data).toEqual([
      {
        studentId: 'stu-1041',
        fullName: 'Omar Haddad',
        firstName: 'Omar',
        className: 'EB9 B',
        studentNumber: 'ARZ-S-1041',
        avatarColor: STUDENTS[0].avatarColor,
        attendanceToday: 'present',
        termAverage: 15.6,
        isPrimary: true,
      },
      expect.objectContaining({ studentId: 'stu-3188', isPrimary: false, className: 'EB6 A' }),
    ]);

    await signInAs(DEMO_LOGINS.student);
    const s = await settled(() => useChildren());
    expect(s.current().error).toMatchObject({ status: 403 });
  });
});
