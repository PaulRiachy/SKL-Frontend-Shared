// §6m Agenda (docs/reference/spec-agenda-lessons.md #72, spec-screens.md #22). The student's week,
// assembled by the server from lessons, homework, agenda notes, conduct notes and signatures.
// `subjectCode` / `subject` on rows are our additions (ADR-021, to confirm with the backend): they drive the
// subject chip. Students never get `signature.note` (spec: "signature.note is left out for students").
import type { IsoDate, IsoInstant, Uuid } from './common';

export interface AgendaQuery {
  /** Any day of the week; the server answers with that Monday-to-Friday week (ADR-021). */
  weekOf: IsoDate;
}

export type AgendaDayStatus = 'signed' | 'unsigned' | 'upcoming';

export interface AgendaPeriod {
  period: number;
  subject: string;
  /** ADR-021 (our addition): the CMS subject code for the chip. */
  subjectCode: string | null;
  teacher: string;
  topic: string | null;
  lessonId: Uuid | null;
  /** Number of class materials on this lesson. */
  materials: number | null;
  /** Today only: the period has not ended yet (shown as a "Later today" chip). */
  laterToday: boolean | null;
}

export type AgendaHomeworkStatus = 'todo' | 'missing' | 'submitted' | 'marked';

export interface AgendaHomework {
  homeworkId: Uuid;
  title: string;
  /** Due date. */
  due: IsoDate;
  status: AgendaHomeworkStatus;
  /** Handed in after the due time (spec #30 `late`). */
  late: boolean | null;
  /** ADR-021 (our addition). */
  subject: string | null;
  /** ADR-021 (our addition). */
  subjectCode: string | null;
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
  note: string | null;
}

export interface AgendaDay {
  date: IsoDate;
  status: AgendaDayStatus;
  periods: AgendaPeriod[];
  homeworkGiven: AgendaHomework[];
  homeworkDue: AgendaHomework[];
  notes: string[];
  remarks: AgendaRemark[];
  signature: AgendaSignature | null;
}

export interface AgendaWeek {
  /** Past school days (any week) still waiting for a signature. */
  unsignedDates: IsoDate[];
  days: AgendaDay[];
}
