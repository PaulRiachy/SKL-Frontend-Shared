// Registrar document requests (parent-app.html `DOC_TYPES` / `docReqs` @1774, extracted in C27). The spec gives each type
// an English title and, for the school certificate, its official Arabic one (spec #101 example). No French title.
import type { DocumentRequestStatus, DocumentType, DocumentTypeInfo } from '../../api/types/documentRequests';
import type { Locale } from '../../api/types/common';

export const PICKUP_HOURS: Record<Locale, string> = {
  en: 'Mon–Fri 07:30–14:00',
  fr: 'Lun.–ven. 07:30–14:00',
  ar: 'الاثنين – الجمعة 07:30–14:00',
};

export const PROCESSING_NOTE: Record<Locale, string> = {
  en: 'Most documents are ready within 3 working days. Bring your ID when collecting.',
  fr: 'La plupart des documents sont prêts sous 3 jours ouvrables. Apportez votre pièce d’identité pour les retirer.',
  ar: 'تجهز معظم المستندات خلال 3 أيام عمل. يُرجى إحضار الهوية عند الاستلام.',
};

export const DOCUMENT_TYPES: DocumentTypeInfo[] = [
  { type: 'schoolCertificate', titleEn: 'School certificate', titleAr: 'إفادة مدرسية', feePerCopy: 0 },
  { type: 'transcript', titleEn: 'Transcript of marks', titleAr: null, feePerCopy: 5 },
  { type: 'embassyLetter', titleEn: 'Enrolment letter for embassy', titleAr: null, feePerCopy: 0 },
  { type: 'transferCertificate', titleEn: 'Transfer certificate', titleAr: null, feePerCopy: 5 },
];

export interface SeedDocumentRequest {
  requestId: string;
  studentId: string;
  type: DocumentType;
  language: Locale;
  copies: number;
  purpose: string | null;
  feePerCopy: number;
  status: DocumentRequestStatus;
  requestedDate: string;
}

export const DOCUMENT_REQUESTS: SeedDocumentRequest[] = [
  {
    requestId: 'doc-002',
    studentId: 'stu-3188',
    type: 'schoolCertificate',
    language: 'ar',
    copies: 1,
    purpose: 'Ministry of Social Affairs file',
    feePerCopy: 0,
    status: 'submitted',
    requestedDate: '2026-11-12',
  },
  {
    requestId: 'doc-001',
    studentId: 'stu-1041',
    type: 'embassyLetter',
    language: 'fr',
    copies: 2,
    purpose: 'Visa application — French embassy',
    feePerCopy: 0,
    status: 'ready',
    requestedDate: '2026-11-03',
  },
];
