// §6o Conduct notes (docs/reference/spec-conduct.md #87, spec-screens.md #20).
// Parents acknowledge (#90) and reply (#91). Teacher list/create (#88/#89) are typed in C36.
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
  acknowledged: boolean | null;
  /** Parents only. */
  replySent: boolean | null;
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
