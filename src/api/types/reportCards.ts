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
  /** Omitted when the school has not set a release date. */
  releaseOn?: IsoDate | null;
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
  /**
   * Teachers only (#50 "T" variant, C43): flat fields, omitted for students and parents. `status` is the draft's stage,
   * `isHomeroom` = the caller is the class's homeroom teacher, `subjectComment` the caller's first subject's comment
   * (every subject's own comment is on `subjects[].comment`), `editableSubjectIds` the subjects the caller may still
   * comment on (empty once the card is submitted or approved).
   */
  status?: ReportCardStatus | null;
  isHomeroom?: boolean | null;
  subjectComment?: string | null;
  homeroomComment?: string | null;
  editableSubjectIds?: Uuid[] | null;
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
  commentsDueAt?: IsoDate | null;
  releaseAt?: IsoDate | null;
  /** Server label of the term, e.g. "1st term 2026–2027". */
  term: string;
  /** Class name, e.g. "EB9 B". */
  className: string;
  summary: ReportCardStatusSummary;
  students: ClassReportCardRow[];
}

/** #54 (TH for the homeroom fields). */
export interface UpdateCommentsRequest {
  /** Required with `subjectComment` (C43): which of the caller's subjects. */
  subjectId?: string;
  subjectComment?: string;
  /** Homeroom only (403 otherwise). */
  homeroomComment?: string;
  /** Free text, at most 100 characters (C41). The app sends the mention's label ("Very good"). */
  conduct?: string;
  effort?: string;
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
