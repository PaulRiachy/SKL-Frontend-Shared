// §6e Notifications (docs/reference/spec-announcements-notifications.md #21–#23, spec-screens.md #05).
// One row per recipient, written when the push is sent.
import type { IsoInstant, PageQuery, Uuid } from './common';

/**
 * The backend's categories (APIs_INFO Communication.md, C41): grade, homework, attendance, chat, fee, slip,
 * meeting, conduct, news, document, invigilation. The older names stay for pushes and mocks. Unknown values
 * from the server render with the generic bell icon.
 */
export type NotificationType =
  | 'grade'
  | 'homework'
  | 'attendance'
  | 'chat'
  | 'fee'
  | 'slip'
  | 'meeting'
  | 'conduct'
  | 'news'
  | 'document'
  | 'invigilation'
  | 'agenda'
  | 'material'
  | 'exam'
  | 'message'
  | 'teacher'
  | 'announcement'
  | 'school'
  | 'submission';

/** Where a tap leads: `screen` is a spec screen name (e.g. "Grades"), mapped by linking.routeForTarget. */
export interface NotificationTarget {
  screen: string;
  /** Free JSON from the server (Q5). Only string and number values are passed on to the screen. */
  params?: Record<string, unknown> | null;
}

export interface NotificationItem {
  id: string;
  type: NotificationType;
  title: string;
  text: string;
  /** Parents: the child it is about (switch child before opening). */
  studentId?: Uuid | null;
  studentFirstName?: string | null;
  /** Left out when the notification has no screen. */
  target?: NotificationTarget | null;
  read: boolean;
  at: IsoInstant;
}

export interface NotificationsPage {
  unread: number;
  items: NotificationItem[];
  hasMore: boolean;
}

export type NotificationsQuery = PageQuery;
