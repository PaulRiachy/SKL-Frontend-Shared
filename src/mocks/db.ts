// The mock database (API-LAYER §4): a typed, mutable in-memory store built from seed/.
// Handlers read and MUTATE it so the UI reflects actions within a session. `resetDb()` rebuilds it in
// place (Jest beforeEach, Detox between tests), so modules holding `db` keep a valid reference.
// Must stay free of native imports: the Postman export loads it in Node.
import type { Platform, Locale } from '../api/types/common';
import { CLASSES, SCHOOL, SUBJECTS, TERMS } from './seed/school';
import { GRADES, TERM_HISTORY } from './seed/grades';
import { LOCKED_REPORT_CARDS, REPORT_CARDS } from './seed/reportCards';
import { GUARDIAN_LINKS, STUDENTS, TEACHING_ASSIGNMENTS, USERS } from './seed/people';
import {
  defaultPrefs,
  PARENT_BADGES,
  STUDENT_BADGES,
  STUDENT_STATS,
  TEACHER_BADGES,
  TEACHER_STATS,
} from './seed/state';
import { NOTIFICATIONS } from './seed/notifications';
import { AGENDA_SIGNATURES, signatureFileId } from './seed/agenda';
import { SIGNATURE_PNGS } from './seed/signatures';
import { HOMEWORK_FILES, HOMEWORK_STATE } from './seed/homework';
import type { NotifyPrefs } from './seed/types';

/** One refresh-token family (rotation; reuse of an old generation revokes the family). */
export interface SessionFamily {
  familyId: string;
  userId: string;
  /** Current refresh generation. */
  gen: number;
  revoked: boolean;
}

export interface AccessTokenRow {
  userId: string;
  familyId: string;
  expired: boolean;
}

export interface DeviceRow {
  userId: string;
  /** The sign-in (refresh family) that registered it: logout removes only this device. */
  familyId: string;
  pushToken: string;
  platform: Platform;
  locale: Locale;
}

export interface FileRow {
  fileId: string;
  ownerId: string;
  purpose: string;
  /** In mock mode the "storage URL" is the local URI the app uploaded. */
  uri: string;
  name: string;
  contentType: string;
  sizeBytes: number;
  /** Files any signed-in user may open (materials, announcements). Default: the owner only. */
  audience?: 'all';
  /** Files about students (agenda signatures): those students and their guardians may open them too. */
  studentIds?: string[];
}

/** The four seeded signature images (seed/signatures.ts), uploaded by Fadi Haddad for both children. */
function seededFiles(): FileRow[] {
  return ([1, 2, 3, 4] as const).map(v => ({
    fileId: signatureFileId(v),
    ownerId: 'u-201',
    purpose: 'signature',
    uri: SIGNATURE_PNGS[v],
    name: `signature-${v}.png`,
    contentType: 'image/png',
    sizeBytes: Math.ceil((SIGNATURE_PNGS[v].length * 3) / 4),
    studentIds: ['stu-1041', 'stu-3188'],
  }));
}

/** 1×1 PNG: seeded hand-ins have no real scan behind them. */
const PLACEHOLDER_URI =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

/** The seeded homework hand-ins (seed/homework.ts): the student and their guardians may open them (teachers: C33). */
function seededHomeworkFiles(): FileRow[] {
  return HOMEWORK_FILES.map(f => ({
    fileId: f.fileId,
    ownerId: f.ownerId,
    purpose: 'submission',
    uri: PLACEHOLDER_URI,
    name: f.name,
    contentType: f.contentType,
    sizeBytes: 420 * 1024,
    studentIds: [f.studentId],
  }));
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export function buildDb() {
  return {
    school: clone(SCHOOL),
    terms: clone(TERMS),
    subjects: clone(SUBJECTS),
    classes: clone(CLASSES),
    users: clone(USERS),
    students: clone(STUDENTS),
    guardianLinks: clone(GUARDIAN_LINKS),
    teachingAssignments: clone(TEACHING_ASSIGNMENTS),
    studentStats: clone(STUDENT_STATS),
    studentBadges: clone(STUDENT_BADGES),
    parentBadges: clone(PARENT_BADGES),
    teacherBadges: clone(TEACHER_BADGES),
    teacherStats: clone(TEACHER_STATS),
    /** One row per recipient (spec #21). */
    notifications: clone(NOTIFICATIONS),
    /** userId → notify switches (filled from the role defaults). */
    preferences: Object.fromEntries(USERS.map(u => [u.id, defaultPrefs(u.roles)])) as Record<string, NotifyPrefs>,
    sessions: [] as SessionFamily[],
    accessTokens: {} as Record<string, AccessTokenRow>,
    devices: [] as DeviceRow[],
    files: [...seededFiles(), ...seededHomeworkFiles()],
    /** homeworkId → studentId → hand-in state (mutated by homework.handIn, C16). */
    homeworkState: clone(HOMEWORK_STATE),
    /** `userId|METHOD|path|Idempotency-Key` → first response (hand-ins replay it, spec §1.2). */
    idempotency: {} as Record<string, { status: number; body: unknown }>,
    /** Agenda signatures: studentId → date → signature (mutated by agenda.sign, C24). */
    agendaSignatures: clone(AGENDA_SIGNATURES),
    /** studentId → termId → subjects with their assessments (C17; teachers publish/score in C31). */
    grades: clone(GRADES),
    /** studentId → past term averages + rank per term (term_averages rows). */
    termHistory: clone(TERM_HISTORY),
    /** Released report-card snapshots (C17; parents acknowledge in C25). */
    reportCards: clone(REPORT_CARDS),
    /** Cards not released yet (403 REPORT_CARD_LOCKED). */
    lockedReportCards: clone(LOCKED_REPORT_CARDS),
    /** reportCardId → PDF requests so far (SLOW_PDF_CARDS answer 503 on the first one, C17). */
    reportCardPdfAttempts: {} as Record<string, number>,
    /** Counter for generated ids (tokens, files). */
    seq: 0,
  };
}

export type MockDb = ReturnType<typeof buildDb>;

export const db: MockDb = buildDb();

export function resetDb(): void {
  const fresh = buildDb();
  for (const key of Object.keys(db) as (keyof MockDb)[]) {
    delete (db as Partial<MockDb>)[key];
  }
  Object.assign(db, fresh);
}

export function nextId(prefix: string): string {
  db.seq += 1;
  return `${prefix}-${db.seq.toString(36).padStart(4, '0')}`;
}

// ---- lookups ------------------------------------------------------------------------------------

export const find = {
  user: (id: string) => db.users.find(u => u.id === id),
  userByEmail: (email: string) => db.users.find(u => u.email.toLowerCase() === email.trim().toLowerCase()),
  student: (id: string) => db.students.find(s => s.id === id),
  studentOfUser: (userId: string) => db.students.find(s => s.userId === userId),
  class: (id: string) => db.classes.find(c => c.id === id),
  subject: (code: string) => db.subjects.find(s => s.code === code),
  childrenOf: (parentUserId: string) => db.guardianLinks.filter(l => l.parentUserId === parentUserId),
};
