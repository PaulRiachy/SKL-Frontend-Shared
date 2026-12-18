// §6b Config, badges and me handlers (spec-config-me.md #8–#14).
import { endpoints } from '../../api/endpoints';
import { problem, registerMockHandler } from '../../api/transport/mockRegistry';
import type { AcademicTerm, Badges, CmsConfigWire, ParentBadges, Preferences, ProfileChild, PublicConfig } from '../../api/types/config';
import type { Locale } from '../../api/types/common';
import type { Role } from '../../theme/roleThemes';
import { normalizePhone } from '../../utils/phone';
import { withCaller } from '../auth';
import { db, find } from '../db';
import { CMS_VERSION, ROLE_ACCENT, quickAccessFor, sidebarFor } from '../seed/cms';
import { notifyKeysFor } from '../seed/state';
import type { SeedStudent, SeedUser } from '../seed/types';
import { accessStudent, isLocale } from './access';
import { unsignedDatesOf } from './agenda';
import { beirutDate } from './home';
import { homeworkItemsOf } from './homework';
import { parentUnreadMessages, studentUnreadMessages, teacherUnreadMessages } from './messaging';
import { pendingSlipsOf } from './slips';

const ROLES: readonly Role[] = ['student', 'parent', 'teacher'];
export const CMS_ETAG = `"cms-v${CMS_VERSION}"`;

const TERM_LABELS: Record<Locale, string[]> = {
  en: ['1st term', '2nd term', '3rd term'],
  fr: ['1er trimestre', '2e trimestre', '3e trimestre'],
  ar: ['الفصل الأول', 'الفصل الثاني', 'الفصل الثالث'],
};

function cmsConfig(role: Role, locale: Locale): CmsConfigWire {
  const terms: AcademicTerm[] = db.terms.map(t => ({ ...t, label: TERM_LABELS[locale][t.number - 1] ?? t.label }));
  return {
    cmsVersion: CMS_VERSION,
    direction: locale === 'ar' ? 'rtl' : 'ltr',
    academicConfig: {
      academicYear: db.school.academicYear,
      activeTermId: db.school.activeTermId,
      terms,
      defaultDayStart: '07:40',
      defaultDayEnd: '15:00',
      bellSchedules: [{ gradeLevels: ['EB9'], dayStart: '07:40', dayEnd: '15:00', breaks: [{ label: 'Break', start: '10:00', end: '10:20' }] }],
    },
    settings: { rankVisibleToStudents: db.school.rankVisibleToStudents },
    theme: { accentColor: ROLE_ACCENT[role] },
    school: { name: db.school.name, nameAr: db.school.nameAr },
    labels: {},
    quickAccess: quickAccessFor(role, locale),
    sidebar: sidebarFor(role, locale),
    links: { privacyPolicy: db.school.privacyPolicy },
  };
}

export function registerConfigHandlers(): void {
  registerMockHandler(endpoints.config.cmsPublic, () => {
    const body: PublicConfig = {
      school: { name: db.school.name, nameAr: db.school.nameAr },
      languages: ['en', 'ar', 'fr'],
      theme: { accentColor: ROLE_ACCENT.student },
    };
    return { body };
  });

  registerMockHandler(endpoints.config.cms, req =>
    withCaller(req, user => {
      const role = req.query.role ?? user.roles[0];
      const locale = req.query.locale ?? 'en';
      if (!(ROLES as readonly unknown[]).includes(role) || !isLocale(locale)) {
        return problem(400, 'INVALID_FIELDS', 'Unknown role or locale');
      }
      if (req.headers['if-none-match'] === CMS_ETAG) {
        return { status: 304, headers: { etag: CMS_ETAG } };
      }
      return { body: cmsConfig(role as Role, locale), headers: { etag: CMS_ETAG } };
    }),
  );

  registerMockHandler(endpoints.config.badges, req =>
    withCaller<Badges>(req, user => {
      const studentId = req.query.studentId ? String(req.query.studentId) : undefined;
      // A teacher who is also a parent: ?studentId= asks for the parent workspace (per child).
      if (user.roles.includes('teacher') && !(studentId && user.roles.includes('parent'))) {
        return { body: { ...(db.teacherBadges[user.id] ?? zeroTeacher()), messages: teacherUnreadMessages(user.id) } };
      }
      if (user.roles.includes('parent')) {
        const access = accessStudent(user, studentId);
        if (!access.ok) {
          return studentId ? access.error : problem(400, 'INVALID_FIELDS', 'studentId is required for parents');
        }
        return { body: parentBadgesOf(user, access.student) };
      }
      if (studentId && studentId !== user.studentId) {
        return problem(403, 'NOT_LINKED', 'Not your student record');
      }
      const seeded = db.studentBadges[user.id] ?? { agenda: 0, notifications: 0, messages: 0 };
      const student = user.studentId ? find.student(user.studentId) : undefined;
      return {
        body: {
          ...seeded,
          // The days a parent still has to sign, as in the agenda (C25).
          agenda: student ? unsignedDatesOf(student, beirutDate()).length : seeded.agenda,
          // Messages (every role): the unread count over the caller's threads (C20), so reading a thread clears it.
          messages: studentUnreadMessages(user.id),
        },
      };
    }),
  );

  registerMockHandler(endpoints.config.profile, req =>
    withCaller(req, user => {
      const children: ProfileChild[] | null = user.roles.includes('parent')
        ? find.childrenOf(user.id).flatMap(l => {
            const s = find.student(l.studentId);
            return s ? [{ studentId: s.id, fullName: s.fullName, className: find.class(s.classId)?.name ?? '' }] : [];
          })
        : null;
      return {
        body: {
          userId: user.id,
          fullName: user.fullName,
          displayName: user.displayName,
          email: user.email,
          phone: user.phone,
          roles: user.roles,
          schoolName: db.school.name,
          children,
        },
      };
    }),
  );

  registerMockHandler(
    endpoints.config.updateProfile,
    req =>
      withCaller(req, user => {
        const body = (req.body ?? {}) as unknown as Record<string, unknown>;
        const managed = Object.keys(body).filter(k => k !== 'phone');
        if (managed.length > 0) {
          return problem(403, 'FIELD_MANAGED_BY_SCHOOL', 'Only the school can change this field');
        }
        const phone = typeof body.phone === 'string' ? normalizePhone(body.phone) : null;
        if (!phone) {
          return problem(400, 'INVALID_FIELDS', 'Invalid phone number', { phone: ['Use the international format, e.g. +961 70 123 456.'] });
        }
        user.phone = phone;
        return { body: { fullName: user.fullName, email: user.email, phone: user.phone } };
      }),
    { onErrorScenario: () => problem(403, 'FIELD_MANAGED_BY_SCHOOL', 'Only the school can change this field') },
  );

  registerMockHandler(endpoints.config.preferences, req =>
    withCaller(req, user => ({ body: { notify: { ...db.preferences[user.id] } } satisfies Preferences })),
  );

  registerMockHandler(
    endpoints.config.updatePreferences,
    req =>
      withCaller(req, user => {
        const patch = req.body?.notify;
        if (!patch || typeof patch !== 'object') {
          return problem(400, 'INVALID_FIELDS', 'notify is required');
        }
        const allowed = notifyKeysFor(user.roles);
        const bad = Object.entries(patch).filter(([k, v]) => !allowed.includes(k) || typeof v !== 'boolean');
        if (bad.length > 0) {
          return problem(400, 'INVALID_FIELDS', 'Key not allowed for this role', {
            notify: bad.map(([k]) => `${k} is not a preference of this account.`),
          });
        }
        db.preferences[user.id] = { ...db.preferences[user.id], ...patch };
        return { body: { notify: { ...db.preferences[user.id] } } };
      }),
    { onErrorScenario: () => problem(400, 'INVALID_FIELDS', 'Key not allowed for this role') },
  );

  registerMockHandler(endpoints.config.children, req =>
    withCaller(req, user => {
      if (!user.roles.includes('parent')) {
        return problem(403, 'FORBIDDEN', 'Parents only');
      }
      return {
        body: find.childrenOf(user.id).flatMap(link => {
          const s = find.student(link.studentId);
          if (!s) {
            return [];
          }
          const stats = db.studentStats[s.id];
          return [
            {
              studentId: s.id,
              fullName: s.fullName,
              firstName: s.firstName,
              className: find.class(s.classId)?.name ?? '',
              studentNumber: s.studentNumber,
              avatarColor: s.avatarColor,
              attendanceToday: stats?.attendanceToday ?? null,
              termAverage: stats?.termAverage ?? null,
              isPrimary: link.isPrimary,
            },
          ];
        }),
      };
    }),
  );
}

/** Counted from the same data as the screens, so a badge never disagrees with the list it opens (C24). */
function parentBadgesOf(user: SeedUser, student: SeedStudent): ParentBadges {
  return {
    ...(db.parentBadges[user.id]?.[student.id] ?? zeroParent()),
    messages: parentUnreadMessages(user.id, student.id),
    agendaUnsigned: unsignedDatesOf(student, beirutDate()).length,
    missingHomework: homeworkItemsOf(student.id).filter(h => h.status === 'missing').length,
    pendingSlips: pendingSlipsOf(student.id).length,
    unackedReportCards: db.reportCards.filter(c => c.studentId === student.id && !c.acknowledgedBy).length,
    unackedConductNotes: db.conductNotes.filter(
      n => n.studentId === student.id && n.termId === db.school.activeTermId && n.type !== 'positive' && !n.acknowledged,
    ).length,
  };
}

function zeroTeacher() {
  return { notifications: 0, messages: 0, reportCardsPending: 0, agendaUnsigned: 0, lessonLogMissing: 0, toGrade: 0 };
}

function zeroParent() {
  return {
    notifications: 0,
    messages: 0,
    agendaUnsigned: 0,
    missingHomework: 0,
    newMaterials: 0,
    pendingSlips: 0,
    unackedReportCards: 0,
    unackedConductNotes: 0,
  };
}
