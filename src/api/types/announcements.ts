// §6e Announcements (docs/reference/spec-announcements-notifications.md #19, spec-screens.md #10).
// The teacher create (#20): C36 (ADR-044).
import type { IsoInstant, PageQuery, Uuid } from './common';

export type AnnouncementScope = 'school' | 'class';
export type AnnouncementStatus = 'published' | 'scheduled';
/** ADR-025: our assumed tone list for `badge.tone` (the spec gives no values). */
export type AnnouncementBadgeTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

export interface AnnouncementAuthor {
  name: string;
  /** "Maths EB9 B"; empty for the administration. */
  detail: string;
}

export interface AnnouncementAttachment {
  fileId: Uuid;
  name: string;
  /** ADR-025: our addition. Without it the viewer kind comes from the file extension. */
  contentType?: string | null;
}

export interface AnnouncementBadge {
  label: string;
  tone: AnnouncementBadgeTone;
}

export interface AnnouncementCta {
  label: string;
  /** A drawer key ("calendar"); unknown values are ignored by the phone (ADR-025). */
  targetScreen: string;
}

export interface Announcement {
  id: Uuid;
  by: AnnouncementAuthor;
  scope: AnnouncementScope;
  /** "EB9 B", "Whole school". */
  audienceLabel?: string | null;
  /** Server label ("School", "Weather"). */
  tag?: string | null;
  badge?: AnnouncementBadge | null;
  isHighlighted: boolean;
  title: string;
  body: string;
  attachments: AnnouncementAttachment[];
  cta?: AnnouncementCta | null;
  status: AnnouncementStatus;
  at: IsoInstant;
}

/** GET /announcements: newest first. */
export interface AnnouncementsPage {
  items: Announcement[];
  total: number;
}

export interface AnnouncementsQuery extends PageQuery {
  /** Parents: one child (default: the union over all children). */
  studentId?: Uuid;
  /** Teachers: "Sent by me", scheduled posts included. */
  mine?: boolean;
}

/** Title, body and file limits (our assumption, ADR-044). */
export const ANNOUNCEMENT_TITLE_MAX = 120;
export const ANNOUNCEMENT_BODY_MAX = 2000;
export const ANNOUNCEMENT_MAX_FILES = 5;

export interface AnnouncementAudience {
  classIds: Uuid[];
  includeStudents: boolean;
  includeParents: boolean;
}

/** POST /announcements (#20). Files are uploaded first (purpose=announcement: PDF/JPG/PNG). */
export interface AnnouncementCreateRequest {
  title: string;
  body: string;
  audience: AnnouncementAudience;
  attachmentFileIds: Uuid[];
  /** A future instant: the post stays `scheduled` until then. */
  scheduledAt?: IsoInstant | null;
}

export interface AnnouncementCreateResponse {
  id: Uuid;
  status: AnnouncementStatus;
  recipientCount: number;
  /** null while scheduled. */
  publishedAt?: IsoInstant | null;
}
