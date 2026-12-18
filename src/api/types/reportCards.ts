// §6j Report cards, student/parent side (docs/reference/spec-report-cards.md #49–#51, spec-screens.md
// #16–#17). A released card is a frozen snapshot; before release S/P get 403 REPORT_CARD_LOCKED (no
// preview in v1). Acknowledge (#52) is for parents; the teacher side (#53–#55) comes in C32.
// C41: `mention` arrives as a label ("Very good", parsed to the enum by the hooks); `conduct` and `effort` are
// FREE TEXT (max 100) shown as sent; `attendance` is a server-formatted line (shown as-is). Subjects carry no code.
import type { Mention } from '../../utils/format';
import type { IsoDate, IsoInstant, SignedUrl, Uuid } from './common';

export interface CurrentReportCardTerm {
  termId: Uuid;
  /** Server label, e.g. "1st term 2026–2027". */
  term: string;
  locked: boolean;
  releaseOn: IsoDate;
}

export interface ReportCardSummary {
  reportCardId: Uuid;
  term: string;
  year: string;
  class: string;
  average?: number | null;
  mention?: Mention | null;
  /** Omitted for students when the CMS setting is off. */
  rank?: number | null;
  classSize?: number | null;
  /** Free text, e.g. "Very good"; shown as sent. */
  conduct?: string | null;
  /** Parents only. */
  acknowledged?: boolean | null;
  acknowledgedBy?: string | null;
  acknowledgedAt?: IsoInstant | null;
}

export interface ReportCardList {
  /** The current term (locked until `releaseOn`); null between years. */
  current?: CurrentReportCardTerm | null;
  /** Released cards, newest first. */
  items: ReportCardSummary[];
}

export interface ReportCardSubject {
  name: string;
  subjectId?: Uuid | null;
  teacher?: string | null;
  /** Teacher bulletin editor only (C43 moves it to `subjectId`): the subject code. Not sent to students. */
  code?: string | null;
  mark?: number | null;
  classAverage?: number | null;
  /** Teacher's words, any script. */
  comment?: string | null;
  /** False: not part of the general average. */
  counted?: boolean | null;
}

/** #50 S/P: the released snapshot. */
export interface ReportCard {
  id: Uuid;
  school: { name: string; nameAr?: string | null };
  student: { fullName: string; studentNo: string };
  term: string;
  year: string;
  class: string;
  version: number;
  subjects: ReportCardSubject[];
  generalAverage?: number | null;
  rank?: number | null;
  classSize?: number | null;
  mention?: Mention | null;
  /** Server-formatted, e.g. "38 of 39 days · 1 excused". */
  attendance: string;
  /** Free text, shown as sent. */
  conduct?: string | null;
  effort?: string | null;
  homeroom: { name?: string | null; comment?: string | null };
  coordinator?: string | null;
  coordinatorApproved: boolean;
  /** Parents only. An acknowledgement is per `version`. */
  acknowledged?: boolean | null;
  acknowledgedBy?: string | null;
  acknowledgedAt?: IsoInstant | null;
  /** Teachers only (#50 "T" variant, ADR-040): the editable draft. Omitted for students and parents. */
  edit?: ReportCardEdit;
}

/** #51: a pre-signed PDF link (rank / norank file chosen by the server). 503 = rendering timed out, retry. */
export interface ReportCardPdf extends SignedUrl {
  name: string;
  sizeBytes: number;
}

/** #52, parents. */
export interface AcknowledgeReportCardRequest {
  signerName: string;
  confirmedRead: true;
}

export interface AcknowledgeReportCardResponse {
  acknowledged: boolean;
  acknowledgedBy: string;
  acknowledgedAt: IsoInstant;
}

// ---- Teacher side (C32, ADR-040): #53 checklist, #50 teacher variant, #54 comments, #55 submit ----------

/** draft → commented (PATCH) → submitted (teacher) → approved (coordinator, CMS). */
export type ReportCardStatus = 'draft' | 'commented' | 'submitted' | 'approved';

export const REPORT_CARD_STATUSES: readonly ReportCardStatus[] = ['draft', 'commented', 'submitted', 'approved'];

/** Max length of a comment (ours, ADR-040). */
export const REPORT_COMMENT_MAX = 500;

export interface ClassReportCardRow {
  reportCardId: Uuid;
  studentId: Uuid;
  fullName: string;
  /** Null before the first published mark. */
  generalAvg?: number | null;
  rank?: number | null;
  classSize?: number | null;
  mention?: Mention | null;
  status: ReportCardStatus;
}

export interface ReportCardStatusSummary {
  draft: number;
  commented: number;
  submitted: number;
  approved: number;
  total: number;
}

/** #53 query: omitted termId = the active term. */
export interface ClassReportCardsQuery {
  termId?: string;
}

/** #53 (T). `commentsDueAt` / `releaseAt` are school dates. */
export interface ClassReportCards {
  isHomeroom: boolean;
  commentsDueAt: IsoDate;
  releaseAt: IsoDate;
  /** Server label of the term, e.g. "1st term 2026–2027". */
  term: string;
  /** Class name, e.g. "EB9 B". */
  className: string;
  summary: ReportCardStatusSummary;
  students: ClassReportCardRow[];
}

/** What a teacher can change on one card (#50 T variant). */
export interface ReportCardEdit {
  status: ReportCardStatus;
  /** The caller is the class's homeroom teacher (general comment, conduct and effort are theirs). */
  isHomeroom: boolean;
  /** False once submitted or approved. */
  editable: boolean;
  /** The caller's own subject. */
  subjectId: string;
  subjectName: string;
  /** The caller's own subject comment ('' = not written yet). */
  subjectComment: string;
  homeroomComment: string;
  conduct?: Mention | null;
  effort?: Mention | null;
  approvedBy?: string | null;
  /** Comments due / release (school dates). */
  commentsDueAt: IsoDate;
}

/** #54 (TH for the homeroom fields). */
export interface UpdateCommentsRequest {
  subjectId: string;
  subjectComment?: string;
  /** Homeroom only (403 otherwise). */
  homeroomComment?: string;
  conduct?: Mention;
  effort?: Mention;
}

export interface UpdateCommentsResponse {
  id: Uuid;
  status: ReportCardStatus;
  updatedAt: IsoInstant;
}

/** #55 */
export interface SubmitReportCardResponse {
  status: 'submitted';
  submittedAt: IsoInstant;
  coordinatorNotified: boolean;
}
