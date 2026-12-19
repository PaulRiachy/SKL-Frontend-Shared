// §6q Document requests (APIs_INFO/ParentServices.md, GET/POST /document-requests; spec screens #46 #47). Parents only.
import type { IsoInstant, Locale, Uuid } from './common';

/** The backend's short names. */
export type DocumentType = 'cert' | 'transcript' | 'embassy' | 'transfer';
export type DocumentRequestStatus = 'pending' | 'processing' | 'ready' | 'delivered' | 'rejected';
/** Pick it up at the office, get the PDF in the app, or both (the default). */
export type DeliveryMethod = 'pickup' | 'pdf' | 'both';

/** The server takes 1 to 10 copies (400 otherwise). */
export const MAX_DOCUMENT_COPIES = 10;

export interface DocumentTypeInfo {
  type: DocumentType;
  /** Server label, already in the request language. */
  label: string;
  /** USD, 0 = free. Paid at pickup. */
  feePerCopyUsd: number;
  estimatedDays?: number | null;
}

export interface DocumentRequest {
  id: Uuid;
  studentId: Uuid;
  studentName: string;
  type: DocumentType;
  /** Server label of the type. */
  typeLabel: string;
  language: Locale;
  copies: number;
  deliveryMethod: DeliveryMethod;
  purpose?: string | null;
  feeUsd: number;
  status: DocumentRequestStatus;
  /** The PDF can be downloaded (needs the direct API: not available in live builds, ADR-054). */
  hasReadyPdf: boolean;
  requestedAt: IsoInstant;
  updatedAt?: IsoInstant | null;
}

/** All the parent's children in one list. */
export interface DocumentRequests {
  /** Server labels: "Mon–Fri 07:30–14:00", "Most documents are ready within 3 working days…". */
  pickupHours?: string | null;
  processingNote?: string | null;
  documentTypes: DocumentTypeInfo[];
  requests: DocumentRequest[];
}

export interface CreateDocumentRequest {
  studentId: Uuid;
  type: DocumentType;
  language?: Locale;
  purpose?: string;
  copies?: number;
  deliveryMethod?: DeliveryMethod;
}

/** The request that was created. */
export type CreateDocumentResponse = DocumentRequest;

/** GET /document-requests/{id}/download. Direct API only: mock builds have it, live builds don't (ADR-054). */
export interface DocumentDownload {
  url: string;
  expiresAt: IsoInstant;
  name: string;
}
