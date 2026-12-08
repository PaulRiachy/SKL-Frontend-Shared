// §6e Notification handlers (spec-announcements-notifications.md #21–#23, spec-screens #05).
// The caller's own rows, newest first, paged. Reading keeps the stored notifications badge in step
// (the phone never counts it: it refetches /badges).
import { endpoints } from '../../api/endpoints';
import { problem, registerMockHandler } from '../../api/transport/mockRegistry';
import type { NotificationItem, NotificationsPage } from '../../api/types/notifications';
import { withCaller } from '../auth';
import { db, find } from '../db';
import { isEmpty } from '../scenarios';
import type { SeedNotification } from '../seed/notifications';
import type { SeedUser } from '../seed/types';

const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;

function rowsOf(userId: string): SeedNotification[] {
  return db.notifications.filter(n => n.userId === userId).sort((a, b) => b.at.localeCompare(a.at));
}

function toItem(n: SeedNotification): NotificationItem {
  const student = n.studentId ? find.student(n.studentId) : undefined;
  return {
    id: n.id,
    type: n.type,
    title: n.title,
    text: n.text,
    ...(n.studentId ? { studentId: n.studentId } : {}),
    ...(student ? { studentFirstName: student.firstName } : {}),
    target: n.target,
    read: n.read,
    at: n.at,
  };
}

/** Store the unread count in the badge tables, as the server's counter would. */
function syncBadges(user: SeedUser): void {
  const unread = rowsOf(user.id).filter(n => !n.read);
  const student = db.studentBadges[user.id];
  if (student) {
    student.notifications = unread.length;
  }
  const teacher = db.teacherBadges[user.id];
  if (teacher) {
    teacher.notifications = unread.length;
  }
  const parent = db.parentBadges[user.id];
  if (parent) {
    for (const [studentId, badges] of Object.entries(parent)) {
      badges.notifications = unread.filter(n => n.studentId === studentId).length;
    }
  }
}

function intParam(value: unknown, fallback: number): number | null {
  if (value === undefined || value === null || value === '') {
    return fallback;
  }
  const n = Number(value);
  return Number.isInteger(n) && n >= 1 ? n : null;
}

export function registerNotificationsHandlers(): void {
  registerMockHandler(endpoints.notifications.list, req =>
    withCaller<NotificationsPage>(req, user => {
      const page = intParam(req.query.page, 1);
      const pageSize = intParam(req.query.pageSize, DEFAULT_PAGE_SIZE);
      if (page === null || pageSize === null || pageSize > MAX_PAGE_SIZE) {
        return problem(400, 'VALIDATION', 'page and pageSize must be positive integers (pageSize ≤ 100)');
      }
      const rows = isEmpty(req) ? [] : rowsOf(user.id);
      const start = (page - 1) * pageSize;
      return {
        body: {
          unread: rows.filter(n => !n.read).length,
          items: rows.slice(start, start + pageSize).map(toItem),
          hasMore: start + pageSize < rows.length,
        },
      };
    }),
  );

  registerMockHandler(endpoints.notifications.markRead, req =>
    withCaller<void>(req, user => {
      const row = db.notifications.find(n => n.id === String(req.path.id ?? ''));
      if (!row || row.userId !== user.id) {
        return problem(404, 'NOT_FOUND', 'Notification not found');
      }
      row.read = true;
      syncBadges(user);
      return { status: 204 };
    }),
  );

  registerMockHandler(endpoints.notifications.markAllRead, req =>
    withCaller<void>(req, user => {
      for (const n of db.notifications) {
        if (n.userId === user.id) {
          n.read = true;
        }
      }
      syncBadges(user);
      return { status: 204 };
    }),
  );
}
