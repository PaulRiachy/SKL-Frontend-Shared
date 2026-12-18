// §6e Notifications (docs/reference/spec-announcements-notifications.md #21–#23, spec-screens.md #05).
// One row per recipient, written when the push is sent.
import type { IsoInstant, PageQuery, Uuid } from './common';

/**
 * Assumed (ADR-019): the spec names no list of types. Taken from the prototype rows and the
 * notify switches; unknown values from the server render with the generic bell icon.
 */
export type NotificationType =
  | 'grade'
  | 'homework'
  | 'agenda'
  | 'material'
  | 'exam'
  | 'attendance'
  | 'conduct'
  | 'message'
  | 'teacher'
  | 'announcement'
  | 'school'
  | 'fee'
  | 'submission';

/** Where a tap leads: `screen` is a spec screen name (e.g. "Grades"), mapped by linking.routeForTarget. */
export interface NotificationTarget {
  screen: string;
  params?: Record<string, string> | null;
}

export interface NotificationItem {
  id: string;
  type: NotificationType;
  title: string;
  text: string;
  /** Parents: the child it is about (switch child before opening). */
  studentId?: Uuid | null;
  studentFirstName?: string | null;
  target: NotificationTarget;
  read: boolean;
  at: IsoInstant;
}

export interface NotificationsPage {
  unread: number;
  items: NotificationItem[];
  hasMore: boolean;
}

export type NotificationsQuery = PageQuery;
