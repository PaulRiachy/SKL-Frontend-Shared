// Shared API types (Combined Spec §1.2, §3). Field names follow the spec exactly.
// `Role` comes from the theme (one definition): 'student' | 'parent' | 'teacher'.
export type { Role } from '../../theme/roleThemes';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

/** UUID v7 string (spec §1.2). Shortened in the examples. */
export type Uuid = string;
/** UTC instant, ISO-8601 with `Z`. */
export type IsoInstant = string;
/** School date, `YYYY-MM-DD` (Asia/Beirut local, no conversion). */
export type IsoDate = string;
/** Bell time, `HH:mm` (Asia/Beirut local, no conversion). */
export type IsoTime = string;

export type Locale = 'en' | 'ar' | 'fr';
export type Platform = 'android' | 'ios';

/** RFC 7807 ProblemDetails with the spec's `code` extension (spec §3). */
export interface ProblemDetails {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  instance?: string;
  /** e.g. NOT_LINKED, ALREADY_SUBMITTED (spec §3). */
  code?: string;
  /** Validation errors, field → messages (FluentValidation). */
  errors?: Record<string, string[]>;
  traceId?: string;
}

/** Feeds (spec §1.2): page + pageSize (max 50). */
export interface PageQuery {
  page?: number;
  pageSize?: number;
}

/** Chat and materials (spec §1.2): cursor `before`, the response carries `nextBefore`. */
export interface CursorQuery {
  before?: string;
}

/** A pre-signed download link (spec §6g #29 and the PDF/CSV endpoints). 10 min, video 2 h. */
export interface SignedUrl {
  url: string;
  expiresAt: IsoInstant;
  name: string | null;
  contentType: string | null;
  sizeBytes: number | null;
}
