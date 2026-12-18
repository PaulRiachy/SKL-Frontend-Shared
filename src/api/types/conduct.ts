// §6o Conduct notes (docs/reference/spec-conduct.md #87, spec-screens.md #20).
// Parents acknowledge (#90) and reply (#91). Teacher list/create (#88/#89): C36 (ADR-044).
import type { IsoDate, Uuid } from './common';

/** Detentions count as warnings in the summary (spec #20 rule). */
export type ConductNoteType = 'positive' | 'concern' | 'warning' | 'detention';

export interface ConductNoteAuthor {
  name: string;
  /** "teacher" or an office role. The parent reply is only offered when it is a teacher (#91). */
  role: string;
}

export interface ConductNote {
  id: Uuid;
  type: ConductNoteType;
  /** Server label ("Homework", "Punctuality"): shown as-is. */
  category: string;
  text: string;
  by: ConductNoteAuthor;
  date: IsoDate;
  parentNotified: boolean;
  /** Parents only. */
  acknowledged?: boolean | null;
  /** Parents only. */
  replySent?: boolean | null;
}

/** The whole term: chips filter on the phone. */
export interface ConductSummary {
  positive: number;
  concern: number;
  /** Warnings + detentions. */
  warning: number;
}

/** GET /students/{studentId}/conduct-notes?termId= */
export interface ConductNotes {
  /** Server label: "1st term 2026–2027". */
  term: string;
  /** Server label: "Very good". */
  grade: string;
  /** "Ms. Khoury (homeroom)". */
  gradeBy: string;
  summary: ConductSummary;
  /** Newest first. */
  items: ConductNote[];
}

export interface ConductQuery {
  /** Default: the active term. */
  termId?: Uuid;
}

/** Spec #91: 1–1000 characters. */
export const CONDUCT_REPLY_MAX = 1000;

/** #91, parents: posted into the conversation with the note's author; also acknowledges the note. */
export interface ConductReplyRequest {
  text: string;
}

export interface ConductReplyResponse {
  conversationId: Uuid;
  messageId: Uuid;
}

/** #89: the note text, 1–500 characters (our limit: the spec gives none, ADR-044). */
export const CONDUCT_TEXT_MAX = 500;

export const CONDUCT_TYPES: readonly ConductNoteType[] = ['positive', 'concern', 'warning', 'detention'];

/** Spec #89: notifyParent defaults to off for a positive note and on for the others. */
export function defaultNotifyParent(type: ConductNoteType): boolean {
  return type !== 'positive';
}

/** #88 item: the parent-side note plus who it is about (C43: the backend row has no class, so the screen shows none). */
export interface TeacherConductNote extends ConductNote {
  studentId: Uuid;
  studentName: string;
  /** Always set for a teacher. */
  acknowledged: boolean;
  replySent: boolean;
}

/** GET /conduct-notes?classId=&termId= (teacher): the own notes plus all staff notes for homeroom students. */
export interface ConductClassNotes {
  /** Newest first. The counts (header line) are made on the phone from this list (C43). */
  items: TeacherConductNote[];
}

/** Counts for the header line of the teacher's list: positive, concern, and warning + detention. */
export function conductCounts(items: readonly { type: ConductNoteType }[]): ConductSummary {
  return {
    positive: items.filter(n => n.type === 'positive').length,
    concern: items.filter(n => n.type === 'concern').length,
    warning: items.filter(n => n.type === 'warning' || n.type === 'detention').length,
  };
}

export interface ConductForClassQuery {
  /** Omitted: every class the teacher teaches (ADR-044). */
  classId?: Uuid;
  termId?: Uuid;
}

/** POST /conduct-notes (#89) → 201 `{id, notificationStatus}`; the list is refetched (C43). */
export interface ConductCreateResponse {
  id: Uuid;
  /** `queued` when parents were notified, else `skipped`. */
  notificationStatus: 'queued' | 'skipped';
}

/** POST /conduct-notes (#89) body. */
export interface ConductCreateRequest {
  studentId: Uuid;
  type: ConductNoteType;
  category: string;
  text: string;
  notifyParent: boolean;
}
