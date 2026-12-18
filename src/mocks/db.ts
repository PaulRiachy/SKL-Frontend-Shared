// The mock database (API-LAYER §4): a typed, mutable in-memory store built from seed/.
// Handlers read and MUTATE it so the UI reflects actions within a session. `resetDb()` rebuilds it in
// place (Jest beforeEach, Detox between tests), so modules holding `db` keep a valid reference.
// Must stay free of native imports: the Postman export loads it in Node.
import type { Platform, Locale } from '../api/types/common';
import { CLASSES, SCHOOL, SUBJECTS, TERMS } from './seed/school';
import { GRADEBOOKS } from './seed/gradebook';
import { GRADES, TERM_HISTORY } from './seed/grades';
import { LOCKED_REPORT_CARDS, REPORT_CARDS } from './seed/reportCards';
import { TEACHER_REPORT_CARDS } from './seed/teacherReportCards';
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
import { AGENDA_NOTES, AGENDA_SIGNATURES, signatureFileId } from './seed/agenda';
import { ATTENDANCE } from './seed/attendance';
import { SIGNATURE_PNGS } from './seed/signatures';
import { HOMEWORK, HOMEWORK_ATTACHMENTS, HOMEWORK_FILES, HOMEWORK_STATE } from './seed/homework';
import { DUTIES, PAPER_TASKS, SWAPS, TEACHER_EXAMS } from './seed/examsTeacher';
import { LESSONS, MATERIALS, seededMaterialViews } from './seed/materials';
import { BOARD_PNGS } from './seed/materialBoards';
import { LIBRARY_BOOKS } from './seed/library';
import { ANNOUNCEMENTS } from './seed/announcements';
import { CONDUCT_GRADES, CONDUCT_NOTES } from './seed/conduct';
import { DEMO_VIDEO_URI, demoPdfUri } from './seed/materialPdfs';
import type { NotifyPrefs } from './seed/types';
import type { MedicalUpdateRequest } from '../api/types/profiles';
import { CONVERSATIONS } from './seed/messaging';
import { FEES, SAVED_CARDS } from './seed/fees';
import { SLIPS } from './seed/slips';
import { MEETING_BOOKINGS, MEETING_EVENT } from './seed/meetings';
import { DOCUMENT_REQUESTS } from './seed/documentRequests';
import { STUDENT_PROFILES } from './seed/profiles';
import { CLASS_STATS, ROSTERS } from './seed/rosters';
import type { RollCallStatus } from '../api/types/attendance';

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
  pushToken: string | null;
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
  /** Class files (materials, C18): the class's students, their guardians and the class's teachers. */
  classIds?: string[];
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
    // C18: hand-ins open in the Material viewer; PDFs get a one-page demo document.
    uri: f.contentType === 'application/pdf' ? demoPdfUri(f.name, 1) : PLACEHOLDER_URI,
    name: f.name,
    contentType: f.contentType,
    sizeBytes: 420 * 1024,
    studentIds: [f.studentId],
  }));
}

/** Teachers' homework files (seed/homework.ts, C41): visible to the class and its guardians. */
function seededHomeworkAttachments(): FileRow[] {
  return HOMEWORK_ATTACHMENTS.map(f => ({
    fileId: f.fileId,
    ownerId: f.ownerId,
    purpose: 'homework',
    uri: f.contentType === 'application/pdf' ? demoPdfUri(f.name, 1) : PLACEHOLDER_URI,
    name: f.name,
    contentType: f.contentType,
    sizeBytes: 180 * 1024,
    classIds: [f.classId],
  }));
}

const CONTENT_TYPES = { boardPhoto: 'image/png', pdf: 'application/pdf', slides: 'application/pdf', video: 'video/mp4' } as const;
const EXTENSIONS = { boardPhoto: 'png', pdf: 'pdf', slides: 'pdf', video: 'mp4' } as const;

/** Class materials (seed/materials.ts, C18): visible to the class (students + guardians), board PNGs and demo PDFs. */
function seededMaterialFiles(): FileRow[] {
  return MATERIALS.flatMap(m => {
    if (!m.fileId || m.kind === 'link') {
      return [];
    }
    const uri =
      m.kind === 'boardPhoto' ? BOARD_PNGS[m.board ?? 'thalesConv'] : m.kind === 'video' ? DEMO_VIDEO_URI : demoPdfUri(m.title, m.pages ?? 1);
    return [
      {
        fileId: m.fileId,
        ownerId: TEACHING_ASSIGNMENTS.find(a => a.classId === m.classId && a.subjectCode === m.subjectCode)?.teacherId ?? 'u-900',
        purpose: 'material',
        uri,
        name: `${m.materialId}.${EXTENSIONS[m.kind]}`,
        contentType: CONTENT_TYPES[m.kind],
        sizeBytes: m.sizeBytes ?? 0,
        classIds: [m.classId],
      },
    ];
  });
}

/** Library e-books (seed/library.ts, C18): demo PDFs any signed-in user may open. */
function seededBookFiles(): FileRow[] {
  return LIBRARY_BOOKS.map(b => ({
    fileId: b.fileId,
    ownerId: 'u-900',
    purpose: 'material',
    uri: demoPdfUri(b.title, b.pages),
    name: `${b.bookId}.pdf`,
    contentType: 'application/pdf',
    sizeBytes: b.sizeBytes,
    audience: 'all' as const,
  }));
}

/** Announcement attachments (seed/announcements.ts, C19): school-wide posts are open to everyone, class posts to the class. */
function seededAnnouncementFiles(): FileRow[] {
  return ANNOUNCEMENTS.flatMap(a =>
    a.files.map(f => ({
      fileId: f.fileId,
      ownerId: a.byUserId === 'office' ? 'u-900' : a.byUserId,
      purpose: 'announcement',
      uri: f.contentType === 'application/pdf' ? demoPdfUri(f.name.replace(/\.pdf$/i, ''), f.pages ?? 1) : BOARD_PNGS.density,
      name: f.name,
      contentType: f.contentType,
      sizeBytes: f.sizeBytes,
      ...(a.classId ? { classIds: [a.classId] } : { audience: 'all' as const }),
    })),
  );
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
    /** classId → roster rows (C29, roster-only; teacher classes #108). */
    rosters: clone(ROSTERS),
    /** classId → class stats (#107/#108). */
    classStats: clone(CLASS_STATS),
    /** One row per recipient (spec #21). */
    notifications: clone(NOTIFICATIONS),
    /** userId → notify switches (filled from the role defaults). */
    preferences: Object.fromEntries(USERS.map(u => [u.id, defaultPrefs(u.roles)])) as Record<string, NotifyPrefs>,
    sessions: [] as SessionFamily[],
    accessTokens: {} as Record<string, AccessTokenRow>,
    devices: [] as DeviceRow[],
    files: [...seededFiles(), ...seededHomeworkFiles(), ...seededHomeworkAttachments(), ...seededMaterialFiles(), ...seededBookFiles(), ...seededAnnouncementFiles()],
    /** All homework (C33: teachers create more; the seed array stays untouched). */
    homework: clone(HOMEWORK),
    /** homeworkId → studentId → hand-in state (mutated by homework.handIn, C16). */
    homeworkState: clone(HOMEWORK_STATE),
    /** `userId|METHOD|path|Idempotency-Key` → first response (hand-ins replay it, spec §1.2). */
    idempotency: {} as Record<string, { status: number; body: unknown }>,
    /** Term attendance per student (C15; an excuse changes the parents' pending alerts, C25). */
    attendance: clone(ATTENDANCE),
    /** Saved roll calls (C30): `classId|date|period` → studentId → status (+ minutes late). Starts empty. */
    rollCalls: {} as Record<string, Record<string, { status: RollCallStatus; minutesLate: number | null }>>,
    /** Agenda signatures: studentId → date → signature (mutated by agenda.sign, C25). */
    agendaSignatures: clone(AGENDA_SIGNATURES),
    /** "Notes for parents": classId → date → notes (seed + agenda.addNote, C34). */
    agendaNotes: clone(AGENDA_NOTES),
    /** Notes for ONE student's parents (agenda.addNote with studentId, C43): studentId → date → notes. */
    agendaStudentNotes: {} as Record<string, Record<string, string[]>>,
    /** Lessons the teachers logged (lessonLog.save, C34): `classId|date|period` → the lesson. */
    lessonLog: {} as Record<string, { lessonId: string; chapter: string; covered: string }>,
    /** Reminders sent to homeroom parents (agenda.remind, C34): `classId|date` → how many times (429 after 3). */
    agendaReminders: {} as Record<string, number>,
    /** studentId → termId → subjects with their assessments (C17; teachers publish/score in C31). */
    grades: clone(GRADES),
    /** Teacher gradebooks, one per class + subject + term (C31). Mutations write the scores back to `grades`. */
    gradebooks: clone(GRADEBOOKS),
    /** studentId → past term averages + rank per term (term_averages rows). */
    termHistory: clone(TERM_HISTORY),
    /** Released report-card snapshots (C17; parents acknowledge in C25). */
    reportCards: clone(REPORT_CARDS),
    /** Teacher drafts: comments + status per class and student (C32; rows are added on first use). */
    teacherReportCards: clone(TEACHER_REPORT_CARDS),
    /** Cards not released yet (403 REPORT_CARD_LOCKED). */
    lockedReportCards: clone(LOCKED_REPORT_CARDS),
    /** reportCardId → PDF requests so far (SLOW_PDF_CARDS answer 503 on the first one, C17). */
    reportCardPdfAttempts: {} as Record<string, number>,
    /** Lessons with materials and the materials themselves (C18; teachers post/hide/move in C35). */
    lessons: clone(LESSONS),
    materials: clone(MATERIALS),
    /** The digital shelf (#86). */
    libraryBooks: clone(LIBRARY_BOOKS),
    /** userId → material ids opened (POST /materials/{id}/views, idempotent). "New" = not in here. */
    materialViews: seededMaterialViews(),
    /** School news (C19; teachers post in C36). */
    announcements: clone(ANNOUNCEMENTS),
    /** Conduct notes (C19; teachers add in C36, parents acknowledge/reply in C24/C25). */
    conductNotes: clone(CONDUCT_NOTES),
    /** studentId → termId → conduct grade. */
    conductGrades: clone(CONDUCT_GRADES),
    /** Teacher ↔ student/parent threads with their messages (C20). */
    conversations: clone(CONVERSATIONS),
    /** Fee items and the parents' saved cards (C21; fees.pay and fees.saveCard change them, C26). */
    fees: clone(FEES),
    savedCards: clone(SAVED_CARDS),
    /** Permission slips (C26; signing a paid one adds a fee). */
    slips: clone(SLIPS),
    /** Parent–teacher meetings (C27): also the source of the calendar's `meetingBooked` rows and Home's meeting row. */
    meetingEvent: clone(MEETING_EVENT),
    meetingBookings: clone(MEETING_BOOKINGS),
    /** Registrar requests (C27), newest first. */
    documentRequests: clone(DOCUMENT_REQUESTS),
    /** studentId → address, exam, health, pickups (C21; parents add and remove pickups in C28). */
    studentProfiles: clone(STUDENT_PROFILES),
    /** studentId → the open medical review request (#104, C28). The nurse closes it in the CMS (not modelled). */
    medicalUpdates: {} as Record<string, MedicalUpdateRequest>,
    /** userId → wall-clock times of recent sends (429 above 30 per minute, spec #27). */
    messageSendLog: {} as Record<string, number[]>,
    /** The newest generated message time (keeps mock sends in order under the pinned clock). */
    lastMessageAt: null as string | null,
    /** Teacher exams, paper tasks, invigilation duties and swap requests (C37). */
    teacherExams: clone(TEACHER_EXAMS),
    paperTasks: clone(PAPER_TASKS),
    duties: clone(DUTIES),
    swaps: clone(SWAPS),
    /** userId → wall-clock times of recent support requests (429 above 3 per hour, #112). */
    supportLog: {} as Record<string, number[]>,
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
