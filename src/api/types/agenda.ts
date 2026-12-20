// §6m Agenda (docs/reference/spec-agenda-lessons.md #72, spec-screens.md #22). The student's week,
// assembled by the server from lessons, homework, agenda notes, conduct notes and signatures.
// Since C41 homework rows carry no subject, `late` or `subjectCode` (APIs_INFO Agenda.md); period chips take
// their code from `subjectCodeFor` (utils/subjectCodes). Students never get `signature.note` (spec: "signature.note is left out for students").
import type { IsoDate, IsoInstant, Uuid } from './common';

export interface AgendaQuery {
  /** Any day of the week; the server answers with that Monday-to-Friday week (ADR-021). */
  weekOf: IsoDate;
}

export type AgendaDayStatus = 'signed' | 'unsigned' | 'upcoming';

export interface AgendaPeriod {
  period: number;
  subject: string;
  teacher: string;
  topic?: string | null;
  lessonId?: Uuid | null;
  /** Number of class materials on this lesson. */
  materials?: number | null;
  /** Today only: the period has not ended yet (shown as a "Later today" chip). */
  laterToday?: boolean | null;
}

export type AgendaHomeworkStatus = 'todo' | 'missing' | 'submitted' | 'marked';

export interface AgendaHomework {
  homeworkId: Uuid;
  title: string;
  /** Due date. */
  due: IsoDate;
  status: AgendaHomeworkStatus;
}

export type AgendaRemarkType = 'positive' | 'concern';

export interface AgendaRemark {
  by: string;
  type: AgendaRemarkType;
  text: string;
}

export interface AgendaSignature {
  signer: string;
  signedAt: IsoInstant;
  /** Open with GET /files/{fileId}. */
  imageFileId: Uuid;
  /** Parents only. */
  note?: string | null;
}

export interface AgendaDay {
  date: IsoDate;
  status: AgendaDayStatus;
  periods: AgendaPeriod[];
  homeworkGiven: AgendaHomework[];
  homeworkDue: AgendaHomework[];
  notes: string[];
  remarks: AgendaRemark[];
  signature?: AgendaSignature | null;
}

export interface AgendaWeek {
  /** Past school days (any week) still waiting for a signature. */
  unsignedDates: IsoDate[];
  days: AgendaDay[];
}

/** #73, parents. The PNG is uploaded first (POST /files, purpose `signature`). Sent with an Idempotency-Key. */
export interface SignAgendaRequest {
  dates: IsoDate[];
  signatureFileId: Uuid;
  signerName: string;
  noteToTeacher?: string;
  confirmedRead: true;
}

export interface SignAgendaResponse {
  signedDates: IsoDate[];
  signedAt: IsoInstant;
  remainingUnsignedCount: number;
}

// ---- Teachers (C34) --------------------------------------------------------------------------------------
// #74 GET /classes/{classId}/agenda?weekOf= : one class's week. Subject teachers see their own subject only; the
// homeroom teacher also gets `signatures` per day. Field shapes under `homework`/`notes` are assumed (ADR-042).

export type ClassEntryStatus = 'logged' | 'notLogged';

export interface ClassAgendaEntry {
  period: number;
  /** Our additions (ADR-042): the lesson id, who teaches it, whether it is the caller's, and "Later today". */
  lessonId?: Uuid | null;
  teacher: string;
  mine: boolean;
  laterToday?: boolean | null;
  subject: string;
  /** ADR-021 (our addition): the CMS subject code for the chip. */
  subjectCode?: string | null;
  topic?: string | null;
  status: ClassEntryStatus;
}

export interface ClassAgendaHomework {
  homeworkId: Uuid;
  title: string;
  due: IsoDate;
  /** Our additions, like AgendaHomework.subject: the day it was given, to split "Given" from "Due". */
  givenOn: IsoDate;
  subject?: string | null;
}

/** Our addition (ADR-042): a remark names the student. */
export interface ClassAgendaRemark extends AgendaRemark {
  studentName: string;
}

export interface ClassSignatureItem {
  studentId: Uuid;
  studentName: string;
  signed: boolean;
  signedAt?: IsoInstant | null;
  /** The parent's note to the teacher. */
  note?: string | null;
  /** Open with GET /files/{fileId}. */
  imageFileId?: Uuid | null;
}

export interface ClassSignatures {
  signedCount: number;
  total: number;
  items: ClassSignatureItem[];
}

export interface ClassAgendaDay {
  date: IsoDate;
  status: AgendaDayStatus;
  entries: ClassAgendaEntry[];
  homework: ClassAgendaHomework[];
  notes: string[];
  remarks: ClassAgendaRemark[];
  /** Homeroom teachers only, and only for days that are not upcoming; null otherwise (the key is always there). */
  signatures?: ClassSignatures | null;
}

export interface ClassAgendaWeek {
  isHomeroom: boolean;
  days: ClassAgendaDay[];
}

/** #75 POST /classes/{classId}/agenda/notes → 201 (the saved note). */
export interface AddAgendaNoteRequest {
  date: IsoDate;
  text: string;
  notifyParents: boolean;
  /** Only this student's parents see the note (P21). Absent = the whole class. */
  studentId?: Uuid;
  /** Needed when the teacher has more than one subject in the class (C43). */
  classCourseId?: Uuid;
}

export const AGENDA_NOTE_MAX = 500;

export interface AddAgendaNoteResponse {
  id: Uuid;
}

/** POST /classes/{classId}/agenda/entries → 201: lesson, homework, parent note and student remark in ONE call (#63). */
export interface CreateAgendaEntryRequest {
  date: IsoDate;
  notifyParents: boolean;
  /** Required with a lesson (chapter + covered); 1–8. */
  period?: number | null;
  /** Required with `homework`, and whenever the teacher has more than one subject in the class. */
  classCourseId?: Uuid | null;
  chapter?: string | null;
  covered?: string | null;
  homework?: { title: string; dueDate: IsoDate } | null;
  parentNote?: string | null;
  /** A conduct remark for one student: `positive` or `concern`. */
  remark?: { studentId: Uuid; type: 'positive' | 'concern'; text: string } | null;
}

export interface CreateAgendaEntryResponse {
  id: Uuid;
  lessonId?: Uuid;
  homeworkId?: Uuid;
  noteId?: Uuid;
  remarkId?: Uuid;
}

/** #76 POST /classes/{classId}/agenda/reminders → 202. Omit studentIds = every unsigned student. Past days only. */
export interface RemindUnsignedRequest {
  date: IsoDate;
  studentIds?: Uuid[];
}

export interface RemindUnsignedResponse {
  queuedCount: number;
}

// ---- GET /classes/{classId}/agenda?weekOf= as the backend sends it (C56, checked live 2026-12-20) ---------------
// The screens use `ClassAgendaWeek` above; `toClassAgendaWeek` (features/agenda/classAgendaWire.ts) converts.

export interface ClassAgendaLessonWire {
  period: number;
  lessonId?: Uuid | null;
  subject?: string | null;
  teacher?: string | null;
  topic?: string | null;
  logged: boolean;
}

export interface ClassAgendaHomeworkWire {
  id: Uuid;
  title: string;
  dateGiven: IsoDate;
  dueDate: IsoDate;
  subject?: string | null;
}

export interface ClassAgendaNoteWire {
  id: Uuid;
  body: string;
  studentId?: Uuid | null;
  studentName?: string | null;
}

export interface ClassAgendaRemarkWire {
  id: Uuid;
  studentId: Uuid;
  studentName?: string | null;
  type: string;
  body: string;
  author?: string | null;
}

export interface ClassAgendaSignatureWire {
  id: Uuid;
  name: string;
  signed: boolean;
  signedAt?: IsoInstant | null;
  parentNote?: string | null;
  signatureImageFileId?: Uuid | null;
}

export interface ClassAgendaDayWire {
  date: IsoDate;
  lessons: ClassAgendaLessonWire[];
  homework: ClassAgendaHomeworkWire[];
  notes: ClassAgendaNoteWire[];
  remarks: ClassAgendaRemarkWire[];
  /** Homeroom teachers only (the key is left out otherwise). Sent for every day of the week, also future ones. */
  signatures?: { signedCount: number; total: number; students: ClassAgendaSignatureWire[] } | null;
}

/** Seven days, Monday to Sunday. */
export interface ClassAgendaWeekWire {
  isHomeroom: boolean;
  days: ClassAgendaDayWire[];
}
