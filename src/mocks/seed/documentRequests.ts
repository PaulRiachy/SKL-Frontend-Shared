// Registrar document requests (parent-app.html `DOC_TYPES` / `docReqs` @1774, extracted in C27). The spec gives each type
// an English title and, for the school certificate, its official Arabic one (spec #101 example). No French title.
import type { DeliveryMethod, DocumentRequestStatus, DocumentType, DocumentTypeInfo } from '../../api/types/documentRequests';
import type { Locale } from '../../api/types/common';

type Tr = Record<Locale, string>;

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

const LABELS: Record<DocumentType, Tr> = {
  cert: { en: 'School certificate', fr: 'Certificat de scolarité', ar: 'إفادة مدرسية' },
  transcript: { en: 'Transcript of marks', fr: 'Relevé de notes', ar: 'كشف علامات' },
  embassy: { en: 'Enrolment letter for embassy', fr: 'Lettre d’inscription pour l’ambassade', ar: 'رسالة تسجيل للسفارة' },
  transfer: { en: 'Transfer certificate', fr: 'Certificat de transfert', ar: 'شهادة انتقال' },
};

const FEES: Record<DocumentType, number> = { cert: 0, transcript: 5, embassy: 0, transfer: 5 };
const DAYS: Record<DocumentType, number> = { cert: 2, transcript: 3, embassy: 3, transfer: 5 };

export const labelOf = (type: DocumentType, locale: Locale) => LABELS[type][locale];

/** The types as the server lists them: labels in the request language. */
export const documentTypesFor = (locale: Locale): DocumentTypeInfo[] =>
  (Object.keys(LABELS) as DocumentType[]).map(type => ({
    type,
    label: LABELS[type][locale],
    feePerCopyUsd: FEES[type],
    estimatedDays: DAYS[type],
  }));

export const feePerCopyOf = (type: DocumentType) => FEES[type];

export interface SeedDocumentRequest {
  requestId: string;
  studentId: string;
  type: DocumentType;
  language: Locale;
  copies: number;
  deliveryMethod: DeliveryMethod;
  purpose: string | null;
  status: DocumentRequestStatus;
  requestedDate: string;
}

export const DOCUMENT_REQUESTS: SeedDocumentRequest[] = [
  {
    requestId: 'doc-002',
    studentId: 'stu-3188',
    type: 'cert',
    language: 'ar',
    copies: 1,
    deliveryMethod: 'pickup',
    purpose: 'Ministry of Social Affairs file',
    status: 'submitted',
    requestedDate: '2026-11-12',
  },
  {
    requestId: 'doc-001',
    studentId: 'stu-1041',
    type: 'embassy',
    language: 'fr',
    copies: 2,
    deliveryMethod: 'both',
    purpose: 'Visa application — French embassy',
    status: 'ready',
    requestedDate: '2026-11-03',
  },
];
