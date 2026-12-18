// §6q Document requests (docs/reference/spec-parent-services.md #101 #102, spec-screens.md #46 #47). Parents only.
import type { IsoDate, Locale, Uuid } from './common';

export type DocumentType = 'schoolCertificate' | 'transcript' | 'embassyLetter' | 'transferCertificate';
export type DocumentRequestStatus = 'submitted' | 'ready' | 'collected';

/** The server takes 1 to 10 copies (400 otherwise). */
export const MAX_DOCUMENT_COPIES = 10;

export interface DocumentTypeInfo {
  type: DocumentType;
  titleEn: string;
  /** null in the spec's transcript example (it leaves it out). */
  titleAr?: string | null;
  /** Not in the spec: asked for in ADR-035. Until then French uses the app's own text. */
  titleFr?: string | null;
  /** USD, 0 = free. Paid at pickup. */
  feePerCopy: number;
}

export interface DocumentRequest {
  requestId: Uuid;
  studentId: Uuid;
  studentName: string;
  className: string;
  type: DocumentType;
  language: Locale;
  copies: number;
  purpose?: string | null;
  feePerCopy: number;
  status: DocumentRequestStatus;
  requestedDate: IsoDate;
}

/** All the parent's children in one list. */
export interface DocumentRequests {
  /** Server labels: "Mon–Fri 07:30–14:00", "Most documents are ready within 3 working days…". */
  pickupHours?: string | null;
  processingNote?: string | null;
  documentTypes: DocumentTypeInfo[];
  requests: DocumentRequest[];
}

/** #102. The server sets the fee. */
export interface CreateDocumentRequest {
  studentId: Uuid;
  type: DocumentType;
  language: Locale;
  purpose?: string;
  copies: number;
}

export interface CreateDocumentResponse {
  requestId: Uuid;
  status: DocumentRequestStatus;
  feePerCopy: number;
}
