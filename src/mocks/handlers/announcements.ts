// §6e Announcements handler (spec-announcements-notifications.md #19, spec-screens #10).
// S: school + own class. P: the union over their children (or one child with studentId). T: school + their
// classes; mine=true = their own posts incl. scheduled. Published only for S/P. Newest first, paged.
// The teacher create (#20) is C36.
import { endpoints } from '../../api/endpoints';
import { problem, registerMockHandler, type MockResult } from '../../api/transport/mockRegistry';
import type { Announcement, AnnouncementsPage } from '../../api/types/announcements';
import { withCaller } from '../auth';
import { db, find } from '../db';
import { listOrEmpty } from '../scenarios';
import type { SeedAnnouncement } from '../seed/announcements';
import type { SeedUser } from '../seed/types';
import { accessStudent, intParam, staffShortName } from './access';

const DEFAULT_PAGE_SIZE = 20;
/** Spec §1.2: feeds take pageSize ≤ 50. */
const MAX_PAGE_SIZE = 50;
const OFFICE_NAME = 'Al-Arz Administration';

function toItem(a: SeedAnnouncement): Announcement {
  return {
    id: a.id,
    by: { name: staffShortName(a.byUserId, OFFICE_NAME), detail: a.detail },
    scope: a.classId ? 'class' : 'school',
    audienceLabel: a.classId ? (find.class(a.classId)?.name ?? '') : 'Whole school',
    tag: a.tag,
    badge: a.badge,
    isHighlighted: a.isHighlighted,
    title: a.title,
    body: a.body,
    attachments: a.files.map(f => ({ fileId: f.fileId, name: f.name, contentType: f.contentType })),
    cta: a.cta,
    status: a.status,
    at: a.at,
  };
}

type Visible = { ok: true; rows: SeedAnnouncement[] } | { ok: false; error: MockResult<never> };

function visibleTo(user: SeedUser, studentId: string | undefined, mine: boolean): Visible {
  if (user.roles.includes('teacher')) {
    if (mine) {
      return { ok: true, rows: db.announcements.filter(a => a.byUserId === user.id) };
    }
    const classIds = new Set([
      ...db.teachingAssignments.filter(t => t.teacherId === user.id).map(t => t.classId),
      ...db.classes.filter(c => c.homeroomTeacherId === user.id).map(c => c.id),
    ]);
    return {
      ok: true,
      rows: db.announcements.filter(
        a => (a.status === 'published' && (!a.classId || classIds.has(a.classId))) || a.byUserId === user.id,
      ),
    };
  }
  let classIds: Set<string>;
  if (studentId) {
    const access = accessStudent(user, studentId);
    if (!access.ok) {
      return { ok: false, error: access.error };
    }
    classIds = new Set([access.student.classId]);
  } else if (user.roles.includes('student')) {
    const own = user.studentId ? find.student(user.studentId) : undefined;
    classIds = new Set(own ? [own.classId] : []);
  } else {
    classIds = new Set(
      find
        .childrenOf(user.id)
        .map(l => find.student(l.studentId)?.classId)
        .filter((c): c is string => !!c),
    );
  }
  return {
    ok: true,
    rows: db.announcements.filter(a => a.status === 'published' && (!a.classId || classIds.has(a.classId))),
  };
}

export function registerAnnouncementsHandlers(): void {
  registerMockHandler(endpoints.announcements.list, req =>
    withCaller<AnnouncementsPage>(req, user => {
      const page = intParam(req.query.page, 1);
      const pageSize = intParam(req.query.pageSize, DEFAULT_PAGE_SIZE);
      if (page === null || pageSize === null || pageSize > MAX_PAGE_SIZE) {
        return problem(400, 'VALIDATION', `page and pageSize must be positive integers (pageSize ≤ ${MAX_PAGE_SIZE})`);
      }
      const studentId = req.query.studentId ? String(req.query.studentId) : undefined;
      const mine = String(req.query.mine ?? '') === 'true';
      const visible = visibleTo(user, studentId, mine);
      if (!visible.ok) {
        return visible.error;
      }
      const rows = listOrEmpty(req, visible.rows).sort((a, b) => b.at.localeCompare(a.at));
      const start = (page - 1) * pageSize;
      return { body: { items: rows.slice(start, start + pageSize).map(toItem), total: rows.length } };
    }),
  );
}
