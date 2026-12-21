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
  /** 1–3. The backend does not send it: derive it from the position when missing. */
  number?: number;
  label: string;
  startDate: IsoDate;
  endDate: IsoDate;
  gradesDueAt?: IsoInstant;
  reportCardReleaseAt?: IsoDate;
  isLocked: boolean;
}

export interface BellBreak {
  label: string;
  /** "HH:mm". */
  start: string;
  end: string;
}

/** One school day's frame for some grade levels (the backend gives no period times: the timetable does). */
export interface BellSchedule {
  gradeLevels: string[];
  dayStart: string;
  dayEnd: string;
  breaks: BellBreak[];
}

/** `GET /cms/config` academicConfig. Left out or empty until the school sets the year up (ADR-047). */
export interface AcademicConfig {
  academicYear?: string | null;
  activeTermId?: string | null;
  terms?: AcademicTerm[] | null;
  defaultDayStart?: string | null;
  defaultDayEnd?: string | null;
  bellSchedules?: BellSchedule[] | null;
}

/** `GET /cms/config/public`, no token: what the sign-in screen may show. */
export interface PublicConfig {
  /** The backend sends the name flat. */
  schoolName?: string | null;
  school?: SchoolInfo | null;
  /** Locales the school offers. */
  languages?: Locale[] | null;
  theme?: CmsTheme | null;
}

export interface SchoolInfo {
  name?: string | null;
  nameAr?: string | null;
  logoUrl?: string | null;
  /** What the CMS "Branding" and "Contacts & FAQs" screens save. */
  schoolName?: string | null;
  tagline?: string | null;
  accentColor?: string | null;
  phone?: string | null;
  email?: string | null;
  hours?: string | null;
  location?: string | null;
}

/** `help` of the config: the FAQs the CMS saves per language. */
export interface HelpWire {
  faqs?: { id?: string | null; question?: string | null; answer?: string | null }[] | null;
}

/** `labels` of the config: what the CMS saves per role and language, screen → label → text. */
export interface CmsLabels {
  screens?: Record<string, Record<string, string>> | null;
}

export interface CmsTheme {
  accentToken?: 'blue' | 'violet' | 'green' | 'teal' | null;
  accentColor?: string | null;
  /** What the CMS saves (light mode): #RRGGBB each. */
  accent?: string | null;
  background?: string | null;
  surface?: string | null;
  text?: string | null;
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

/**
 * What the backend sends for an item (inner shape unverified, Q4): `id`/`order` where we wrote `key`/`sortOrder`,
 * and any field may be left out. `normalizeCmsConfig` turns it into a `CmsNavItem`.
 */
export interface CmsNavItemWire {
  id?: string | null;
  key?: string | null;
  icon?: string | null;
  label?: string | null;
  order?: number | null;
  sortOrder?: number | null;
  isEnabled?: boolean | null;
  badgeKey?: BadgeKey | null;
}

export interface SidebarGroupWire {
  id?: string | null;
  key?: string | null;
  label?: string | null;
  order?: number | null;
  items?: CmsNavItemWire[] | null;
}

export interface QuickAccessWire {
  columns?: number | null;
  rowsPerPage?: number | null;
  alignment?: 'start' | 'center' | null;
  items?: CmsNavItemWire[] | null;
}

/** `GET /cms/config` as the backend sends it. Every section may be `{}` or `[]`. */
export interface CmsConfigWire {
  cmsVersion?: number | null;
  direction?: 'ltr' | 'rtl' | null;
  academicConfig?: AcademicConfig | null;
  settings?: Record<string, unknown> | null;
  theme?: CmsTheme | null;
  school?: SchoolInfo | null;
  labels?: CmsLabels | null;
  /** Server-side UI strings, icon names and section copy: free JSON. */
  ui?: Record<string, unknown> | null;
  icons?: Record<string, unknown> | null;
  sections?: Record<string, unknown> | null;
  help?: HelpWire | null;
  quickAccess?: QuickAccessWire | null;
  /** A flat list of items or a list of groups. */
  sidebar?: (SidebarGroupWire | CmsNavItemWire)[] | null;
  links?: { privacyPolicy?: string | null } | null;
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

/** The config the app uses: `normalizeCmsConfig(wire)`. Navigation is never empty (built-in fallback). */
export interface CmsConfig {
  cmsVersion: number;
  direction: 'ltr' | 'rtl';
  academicConfig: AcademicConfig;
  settings: { rankVisibleToStudents?: boolean } & Record<string, unknown>;
  theme: CmsTheme;
  school: SchoolInfo;
  /** Texts edited in the CMS (ADR-070): the app shows them through i18n and the menus below, not from here. */
  labels: CmsLabels;
  help: HelpWire;
  quickAccess: QuickAccessConfig;
  sidebar: SidebarGroup[];
  links: { privacyPolicy?: string };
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

/** The keys the server sends (any string: the account decides, and a key it does not allow is refused). */
export type NotifyMap = Partial<Record<NotifyKey, boolean>> & Record<string, boolean | undefined>;

export interface Preferences {
  /** The keys depend on the account (see the Notify interfaces). Render what comes, never a fixed list. */
  notify: NotifyMap;
}

/** Merge patch: `{notify: {grades: false}}`. A key the role doesn't have gets 400. */
export interface UpdatePreferencesRequest {
  notify: NotifyMap;
}

// ---- GET /me/children (#14) ---------------------------------------------------------------------

export type AttendanceToday = 'present' | 'absent' | 'late' | null;

export interface ChildSummary {
  studentId: Uuid;
  fullName: string;
  firstName: string;
  className: string;
  studentNumber: string;
  /** null when the school has not set one (the local backend sends null). */
  avatarColor: string | null;
  attendanceToday: AttendanceToday;
  termAverage: number | null;
  isPrimary: boolean;
}
