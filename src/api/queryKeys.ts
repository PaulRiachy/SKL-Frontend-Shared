// Central TanStack query keys (ARCHITECTURE §5, API-LAYER §5 step 3).
// Shape: [module, name, pathParams, query]. `qk.<module>.all` invalidates a whole module.
// Module cards add named factories here, e.g. `homework.forStudent: (studentId, termId?) => …`.
import type { AnyEndpoint, PathValue, QueryValue } from './def';
import { endpoints } from './endpoints';
import type { EndpointModule } from './endpoints';
import type { Role } from './types/common';
import type { MaterialsView } from './types/materials';

export type QueryKey = readonly unknown[];

function compact<T extends Record<string, unknown>>(o: T | undefined): Partial<T> {
  const out: Partial<T> = {};
  if (o) {
    for (const [k, v] of Object.entries(o) as [keyof T, T[keyof T]][]) {
      if (v !== undefined && v !== null) {
        out[k] = v;
      }
    }
  }
  return out;
}

/** A key for any registry entry: `keyFor(endpoints.grades.forStudent, { path: { studentId }, query: { termId } })`. */
export function keyFor(
  entry: AnyEndpoint,
  args: { path?: Record<string, PathValue>; query?: Record<string, QueryValue> } = {},
): QueryKey {
  return [entry.module, entry.name, compact(args.path), compact(args.query)] as const;
}

type ModuleRoots = { readonly [M in EndpointModule]: { readonly all: readonly [M] } };

const roots = Object.fromEntries(
  Object.keys(endpoints).map(m => [m, { all: [m] as const }]),
) as unknown as ModuleRoots;

export const qk = {
  ...roots,
  config: {
    ...roots.config,
    /** Per role and locale; the ETag store keeps the 304 path cheap. */
    cms: (role: Role, locale: string) => keyFor(endpoints.config.cms, { query: { role, locale } }),
    cmsPublic: () => keyFor(endpoints.config.cmsPublic),
    /** Students and teachers: no studentId. Parents: one key per child. */
    badges: (studentId?: string) => keyFor(endpoints.config.badges, { query: { studentId } }),
    /** Prefix of every badges query (any studentId): invalidate after reading notifications. */
    badgesAll: () => [endpoints.config.badges.module, endpoints.config.badges.name] as const,
    profile: () => keyFor(endpoints.config.profile),
    preferences: () => keyFor(endpoints.config.preferences),
    children: () => keyFor(endpoints.config.children),
  },
  home: {
    ...roots.home,
    student: (studentId: string) => keyFor(endpoints.home.student, { path: { studentId } }),
    teacher: (date?: string) => keyFor(endpoints.home.teacher, { query: { date } }),
  },
  timetable: {
    ...roots.timetable,
    /** One week; teachers omit studentId. */
    week: (studentId: string | undefined, weekOf: string) =>
      keyFor(endpoints.timetable.week, { query: { studentId, weekOf } }),
  },
  calendar: {
    ...roots.calendar,
    /** One month (`from`–`to`); parents may omit studentId (all children), teachers always do. */
    range: (studentId: string | undefined, from: string, to: string) =>
      keyFor(endpoints.calendar.range, { query: { studentId, from, to } }),
  },
  agenda: {
    ...roots.agenda,
    /** One student's week (`weekOf` = its Monday). */
    week: (studentId: string, weekOf: string) =>
      keyFor(endpoints.agenda.forStudent, { path: { studentId }, query: { weekOf } }),
    /** Teachers: one class's week (`weekOf` = its Monday, C34). */
    classWeek: (classId: string, weekOf: string) =>
      keyFor(endpoints.agenda.forClass, { path: { classId }, query: { weekOf } }),
  },
  lessonLog: {
    ...roots.lessonLog,
    /** Teachers: the lesson log of a date range. */
    range: (from: string, to: string) => keyFor(endpoints.lessonLog.list, { query: { from, to } }),
  },
  attendance: {
    ...roots.attendance,
    /** One student's term (termId omitted = the active term). */
    forStudent: (studentId: string, termId?: string) =>
      keyFor(endpoints.attendance.forStudent, { path: { studentId }, query: { termId } }),
    /** Teachers: one class, one date, one period (#69). */
    rollCall: (classId: string, date: string, period: number) =>
      keyFor(endpoints.attendance.rollCall, { path: { classId }, query: { date, period } }),
  },
  exams: {
    ...roots.exams,
    /** S/P: one student's session; teachers omit studentId. */
    timetable: (studentId: string | undefined, termId?: string) =>
      keyFor(endpoints.exams.timetable, { query: { studentId, termId } }),
    /** Teachers (#62): their exams of a term. */
    teacherList: (termId?: string) => keyFor(endpoints.exams.list, { query: { termId } }),
    detail: (id: string) => keyFor(endpoints.exams.detail, { path: { id } }),
    submissions: (id: string) => keyFor(endpoints.exams.submissions, { path: { id } }),
  },
  invigilation: {
    ...roots.invigilation,
    mine: (termId?: string) => keyFor(endpoints.invigilation.mine, { query: { termId } }),
    swapCandidates: (dutyId: string) => keyFor(endpoints.invigilation.swapCandidates, { path: { dutyId } }),
    mySwaps: () => keyFor(endpoints.invigilation.mySwaps, {}),
    swapDetail: (id: string) => keyFor(endpoints.invigilation.swapDetail, { path: { id } }),
  },
  reports: {
    ...roots.reports,
    teacher: (termId?: string, classId?: string) => keyFor(endpoints.reports.teacher, { query: { termId, classId } }),
  },
  homework: {
    ...roots.homework,
    /** One student's term (termId omitted = the active term). */
    forStudent: (studentId: string, termId?: string) =>
      keyFor(endpoints.homework.forStudent, { path: { studentId }, query: { termId } }),
    /** One homework; parents pass the child, students may omit it. */
    detail: (homeworkId: string, studentId?: string) =>
      keyFor(endpoints.homework.detail, { path: { homeworkId }, query: { studentId } }),
    /** Teachers: one class's homework (C33). */
    forClass: (classId: string) => keyFor(endpoints.homework.forClass, { path: { classId } }),
    /** Teachers: one homework with the class counts and rows. */
    teacherDetail: (homeworkId: string) => keyFor(endpoints.homework.teacherDetail, { path: { homeworkId } }),
    /** Teachers: one student's hand-in. */
    studentSubmission: (homeworkId: string, studentId: string) =>
      keyFor(endpoints.homework.studentSubmission, { path: { homeworkId, studentId } }),
  },
  grades: {
    ...roots.grades,
    /** One student's term (termId omitted = the active term). */
    forStudent: (studentId: string, termId?: string) =>
      keyFor(endpoints.grades.forStudent, { path: { studentId }, query: { termId } }),
    /** One subject's published assessments. */
    subject: (studentId: string, subjectId: string, termId?: string) =>
      keyFor(endpoints.grades.subject, { path: { studentId, subjectId }, query: { termId } }),
  },
  gradebook: {
    ...roots.gradebook,
    /** Teachers: one class's term (termId omitted = the active term). Both tabs and the #52 sheet. */
    forClass: (classId: string, classCourseId: string, termId?: string) =>
      keyFor(endpoints.gradebook.forClass, { path: { classId }, query: { classCourseId, termId } }),
    /** #43 one assessment with every student's score. */
    assessment: (id: string) => keyFor(endpoints.gradebook.assessment, { path: { id } }),
  },
  reportCards: {
    ...roots.reportCards,
    forStudent: (studentId: string) => keyFor(endpoints.reportCards.forStudent, { path: { studentId } }),
    detail: (reportCardId: string) => keyFor(endpoints.reportCards.detail, { path: { reportCardId } }),
    /** Teachers: one class's checklist (#53). termId omitted = the active term. */
    forClass: (classId: string, termId?: string) =>
      keyFor(endpoints.reportCards.forClass, { path: { classId }, query: { termId } }),
  },
  materials: {
    ...roots.materials,
    /** One view of a student's materials. The `before` cursor is the infinite query's page param, not part of the key. */
    forStudent: (studentId: string, view: MaterialsView, subjectId?: string) =>
      keyFor(endpoints.materials.forStudent, { path: { studentId }, query: { view, subjectId } }),
    /** Teachers (#27): every material of one class. */
    forClass: (classId: string) => keyFor(endpoints.materials.forClass, { path: { classId } }),
    /** Teachers (#69): who has seen one material. */
    views: (materialId: string) => keyFor(endpoints.materials.views, { path: { materialId } }),
  },
  library: {
    ...roots.library,
    forStudent: (studentId: string) => keyFor(endpoints.library.forStudent, { path: { studentId } }),
  },
  conduct: {
    ...roots.conduct,
    forStudent: (studentId: string, termId?: string) =>
      keyFor(endpoints.conduct.forStudent, { path: { studentId }, query: { termId } }),
    /** Teachers (#88): the notes of one class, or of every class. */
    forClass: (classId?: string, termId?: string) => keyFor(endpoints.conduct.forClass, { query: { classId, termId } }),
  },
  announcements: {
    ...roots.announcements,
    /** The infinite feed for one scope (pages are the query's pages, not part of the key). */
    list: (scope: { studentId?: string; mine?: boolean } = {}) =>
      keyFor(endpoints.announcements.list, { query: { studentId: scope.studentId, mine: scope.mine } }),
  },
  notifications: {
    ...roots.notifications,
    /** The infinite feed (pages are the query's pages, not part of the key). */
    list: () => keyFor(endpoints.notifications.list),
  },
  messaging: {
    ...roots.messaging,
    /** Students and teachers: no studentId. Parents: one list per active child. */
    conversations: (studentId?: string) => keyFor(endpoints.messaging.conversations, { query: { studentId } }),
    /** Prefix of every conversations list (any studentId): invalidate after a send or a hub event. */
    conversationsAll: () => [endpoints.messaging.conversations.module, endpoints.messaging.conversations.name] as const,
    /** One thread. The `before` cursor is the infinite query's page param, not part of the key. */
    messages: (conversationId: string) => keyFor(endpoints.messaging.messages, { path: { id: conversationId } }),
  },
  fees: {
    ...roots.fees,
    /** Server-translated titles: the key carries the locale. */
    forStudent: (studentId: string, locale: string) =>
      [...keyFor(endpoints.fees.forStudent, { path: { studentId } }), locale] as const,
  },
  slips: {
    ...roots.slips,
    /** Server-translated titles and details: the key carries the locale. */
    forStudent: (studentId: string, locale: string) =>
      [...keyFor(endpoints.slips.forStudent, { path: { studentId } }), locale] as const,
  },
  meetings: {
    ...roots.meetings,
    /** Server-translated event title and place: the key carries the locale. */
    forStudent: (studentId: string, locale: string) =>
      [...keyFor(endpoints.meetings.forStudent, { path: { studentId } }), locale] as const,
  },
  documentRequests: {
    ...roots.documentRequests,
    /** Server-translated pickup hours and note: the key carries the locale. */
    list: (locale: string) => [...keyFor(endpoints.documentRequests.list), locale] as const,
  },
  profiles: {
    ...roots.profiles,
    student: (studentId: string, locale: string) =>
      [...keyFor(endpoints.profiles.student, { path: { studentId } }), locale] as const,
  },
  teacherClasses: {
    ...roots.teacherClasses,
    /** Without termId: the active term. */
    list: (filter: string, termId?: string) => keyFor(endpoints.teacherClasses.list, { query: { filter, termId } }),
    /** Today's attendance lives in the roster: roll call (C30) invalidates `teacherClasses.all`. */
    detail: (classId: string, date?: string, classCourseId?: string) =>
      keyFor(endpoints.teacherClasses.detail, { path: { classId }, query: { date, classCourseId } }),
  },
  help: {
    ...roots.help,
    get: (locale: string) => [...keyFor(endpoints.help.get), locale] as const,
  },
  files: {
    ...roots.files,
    /** Signed download link for one file (api/files.ts). */
    url: (fileId: string) => ['files', 'url', fileId] as const,
  },
} as const;
