// §6b Config, badges and me (docs/reference/spec-config-me.md, spec-screens.md #03 #04 #33–#35 #39).
// Field names follow the spec. Where the spec elides a shape ("sidebar": [ … ]) the blueprint wins:
// the drawer is `{label?, items: {key, icon, label, badgeKey?}[]}[]` (blueprint C08 DrawerMenu).
import type { Role } from '../../theme/roleThemes';
import type { IsoDate, IsoInstant, Locale, Uuid } from './common';

// ---- GET /cms/config?role=&locale= (#8) ----------------------------------------------------------

export interface CmsConfigQuery {
  role?: Role;
  locale?: Locale;
}

export interface AcademicTerm {
  termId: string;
  number: number;
  label: string;
  startDate: IsoDate;
  endDate: IsoDate;
  gradesDueAt: IsoInstant;
  reportCardReleaseAt: IsoDate;
  isLocked: boolean;
}

export interface AcademicConfig {
  academicYear: string;
  activeTermId: string;
  terms: AcademicTerm[];
}

/** Which counter of GET /badges a tile or drawer item shows. */
export type BadgeKey =
  | keyof StudentBadges
  | keyof ParentBadges
  | keyof TeacherBadges;

/** One quick-access tile or drawer row. `key` is the route key the app maps (unknown keys are hidden). */
export interface CmsNavItem {
  key: string;
  /** Icon name (lucide); the app maps it, unknown names fall back to a dot. */
  icon: string;
  label: string;
  sortOrder: number;
  isEnabled: boolean;
  badgeKey: BadgeKey | null;
}

export interface QuickAccessConfig {
  columns: number;
  rowsPerPage: number;
  alignment: 'start' | 'center';
  items: CmsNavItem[];
}

export interface SidebarGroup {
  key: string;
  /** Group heading; the first group (Home) has none. */
  label: string | null;
  items: CmsNavItem[];
}

export interface CmsConfig {
  cmsVersion: number;
  direction: 'ltr' | 'rtl';
  academicConfig: AcademicConfig;
  settings: { rankVisibleToStudents: boolean };
  theme: { accent: string };
  /** Server-side label overrides, key → text in the requested locale. */
  labels: Record<string, string>;
  quickAccess: QuickAccessConfig;
  sidebar: SidebarGroup[];
  links: { privacyPolicy: string };
}

// ---- GET /badges?studentId= (#9) ----------------------------------------------------------------

export interface StudentBadges {
  agenda: number;
  notifications: number;
  messages: number;
}

/** Per child (studentId). */
export interface ParentBadges {
  notifications: number;
  messages: number;
  agendaUnsigned: number;
  missingHomework: number;
  newMaterials: number;
  pendingSlips: number;
  unackedReportCards: number;
  unackedConductNotes: number;
}

export interface TeacherBadges {
  notifications: number;
  messages: number;
  reportCardsPending: number;
  agendaUnsigned: number;
  lessonLogMissing: number;
  toGrade: number;
}

/** The shape depends on the caller's role. */
export type Badges = StudentBadges | ParentBadges | TeacherBadges;

export interface BadgesQuery {
  studentId?: Uuid;
}

// ---- /me/profile (#10, #11) ---------------------------------------------------------------------

export interface ProfileChild {
  studentId: Uuid;
  fullName: string;
  className: string;
}

export interface Profile {
  userId: Uuid;
  fullName: string;
  displayName: string;
  email: string;
  /** E.164. Null when the school has none (same value as StudentProfile.phone). */
  phone: string | null;
  roles: Role[];
  schoolName: string;
  /** Parents only (null for other roles). */
  children: ProfileChild[] | null;
}

/** Phone only (E.164). Sending fullName or email gets 403 FIELD_MANAGED_BY_SCHOOL. */
export interface UpdateProfileRequest {
  phone: string;
}

/** The spec's PATCH example answers a subset: {fullName, email, phone}. */
export interface UpdateProfileResponse {
  fullName: string;
  email: string;
  phone: string;
}

// ---- /me/preferences (#12, #13) -----------------------------------------------------------------

export interface StudentNotify {
  push: boolean;
  email: boolean;
  grades: boolean;
  homework: boolean;
  announcements: boolean;
  messages: boolean;
}

export interface ParentNotify {
  push: boolean;
  email: boolean;
  attendance: boolean;
  grades: boolean;
  fees: boolean;
  announcements: boolean;
  messages: boolean;
}

export interface TeacherNotify {
  push: boolean;
  email: boolean;
  messages: boolean;
  submissions: boolean;
  announcements: boolean;
}

export type NotifyKey = keyof StudentNotify | keyof ParentNotify | keyof TeacherNotify;

export interface Preferences {
  /** The keys depend on the role (see the Notify interfaces). */
  notify: Partial<Record<NotifyKey, boolean>>;
}

/** Merge patch: `{notify: {grades: false}}`. A key the role doesn't have gets 400. */
export interface UpdatePreferencesRequest {
  notify: Partial<Record<NotifyKey, boolean>>;
}

// ---- GET /me/children (#14) ---------------------------------------------------------------------

export type AttendanceToday = 'present' | 'absent' | 'late' | null;

export interface ChildSummary {
  studentId: Uuid;
  fullName: string;
  firstName: string;
  className: string;
  studentNumber: string;
  avatarColor: string;
  attendanceToday: AttendanceToday;
  termAverage: number | null;
  isPrimary: boolean;
}
