// §6j Report cards, student/parent side (docs/reference/spec-report-cards.md #49–#51, spec-screens.md
// #16–#17). A released card is a frozen snapshot; before release S/P get 403 REPORT_CARD_LOCKED (no
// preview in v1). Acknowledge (#52) is for parents; the teacher side (#53–#55) comes in C32.
// ADR-023: `conduct`/`effort` use the mention enum; `attendance` is a server-formatted line (shown as-is);
// `subjects[].code` is our addition for the subject chip.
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
  average: number;
  mention: Mention;
  /** Omitted for students when the CMS setting is off. */
  rank: number | null;
  classSize: number | null;
  conduct: Mention;
  /** Parents only. */
  acknowledged: boolean | null;
  acknowledgedBy: string | null;
  acknowledgedAt: IsoInstant | null;
}

export interface ReportCardList {
  /** The current term (locked until `releaseOn`); null between years. */
  current: CurrentReportCardTerm | null;
  /** Released cards, newest first. */
  items: ReportCardSummary[];
}

export interface ReportCardSubject {
  name: string;
  /** ADR-023 (our addition). */
  code: string | null;
  teacher: string;
  mark: number;
  classAverage: number;
  /** Teacher's words, any script. */
  comment: string;
}

/** #50 S/P: the released snapshot. */
export interface ReportCard {
  id: Uuid;
  school: { name: string; nameAr: string };
  student: { fullName: string; studentNo: string };
  term: string;
  year: string;
  class: string;
  version: number;
  subjects: ReportCardSubject[];
  generalAverage: number;
  rank: number | null;
  classSize: number | null;
  mention: Mention;
  /** Server-formatted, e.g. "38 of 39 days · 1 excused". */
  attendance: string;
  conduct: Mention;
  effort: Mention;
  homeroom: { name: string; comment: string };
  coordinator: string;
  coordinatorApproved: boolean;
  /** Parents only. */
  acknowledged: boolean | null;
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
