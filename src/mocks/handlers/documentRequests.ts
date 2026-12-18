// §6q Document requests handlers (spec-parent-services.md #101 #102, spec-screens #46 #47). Parents only. The list covers
// all their children, newest first. The server sets the fee. 400 for a bad type, language or number of copies.
import { endpoints } from '../../api/endpoints';
import { problem, registerMockHandler } from '../../api/transport/mockRegistry';
import { MAX_DOCUMENT_COPIES, type CreateDocumentResponse, type DocumentDownload, type DocumentRequest, type DocumentRequests } from '../../api/types/documentRequests';
import { withCaller } from '../auth';
import { db, find, nextId } from '../db';
import { listOrEmpty } from '../scenarios';
import { documentTypesFor, feePerCopyOf, labelOf, PICKUP_HOURS, PROCESSING_NOTE, type SeedDocumentRequest } from '../seed/documentRequests';
import { accessStudent, isLocale, localeOf } from './access';
import { beirutDate } from './home';

const DELIVERY = ['pickup', 'pdf', 'both'];

function wireOf(r: SeedDocumentRequest, locale: 'en' | 'fr' | 'ar'): DocumentRequest {
  const at = `${r.requestedDate}T09:00:00Z`;
  return {
    id: r.requestId,
    studentId: r.studentId,
    studentName: find.student(r.studentId)?.fullName ?? '',
    type: r.type,
    typeLabel: labelOf(r.type, locale),
    language: r.language,
    copies: r.copies,
    deliveryMethod: r.deliveryMethod,
    ...(r.purpose ? { purpose: r.purpose } : {}),
    feeUsd: feePerCopyOf(r.type) * r.copies,
    status: r.status,
    hasReadyPdf: r.status === 'ready' && r.deliveryMethod !== 'pickup',
    requestedAt: at,
    updatedAt: at,
  };
}

export function registerDocumentRequestsHandlers(): void {
  registerMockHandler(endpoints.documentRequests.list, req =>
    withCaller<DocumentRequests>(req, user => {
      if (!user.roles.includes('parent')) {
        return problem(403, 'FORBIDDEN', 'Parents only');
      }
      const locale = localeOf(req.headers);
      const children = find.childrenOf(user.id).map(l => l.studentId);
      // New requests go to the front of the list, so the same day keeps the newest first.
      const rows = db.documentRequests
        .filter(r => children.includes(r.studentId))
        .sort((a, b) => b.requestedDate.localeCompare(a.requestedDate));
      return {
        body: {
          pickupHours: PICKUP_HOURS[locale],
          processingNote: PROCESSING_NOTE[locale],
          documentTypes: documentTypesFor(locale),
          requests: listOrEmpty(req, rows).map(r => wireOf(r, locale)),
        },
      };
    }),
  );

  registerMockHandler(endpoints.documentRequests.create, req =>
    withCaller<CreateDocumentResponse>(req, user => {
      if (!user.roles.includes('parent')) {
        return problem(403, 'FORBIDDEN', 'Parents only');
      }
      const body = req.body;
      const access = accessStudent(user, body?.studentId);
      if (!access.ok) {
        return access.error;
      }
      const type = body?.type;
      const info = documentTypesFor('en').find(d => d.type === type);
      const fieldErrors: Record<string, string[]> = {};
      if (!info) {
        fieldErrors.type = ['Unknown document type.'];
      }
      const language = body?.language ?? 'en';
      const copies = body?.copies ?? 1;
      const delivery = body?.deliveryMethod ?? 'both';
      if (!DELIVERY.includes(delivery)) {
        fieldErrors.deliveryMethod = ["Must be 'pickup', 'pdf' or 'both'."];
      }
      if (!isLocale(language)) {
        fieldErrors.language = ['Must be ar, fr or en.'];
      }
      if (!Number.isInteger(copies) || Number(copies) < 1 || Number(copies) > MAX_DOCUMENT_COPIES) {
        fieldErrors.copies = [`Must be between 1 and ${MAX_DOCUMENT_COPIES}.`];
      }
      if (!body || !info || Object.keys(fieldErrors).length) {
        return problem(400, 'INVALID_FIELDS', 'Bad document request', fieldErrors);
      }
      const row: SeedDocumentRequest = {
        requestId: nextId('doc'),
        studentId: access.student.id,
        type: info.type,
        language,
        copies,
        deliveryMethod: delivery,
        purpose: body.purpose?.trim() || null,
        status: 'submitted',
        requestedDate: beirutDate(),
      };
      db.documentRequests.unshift(row);
      return { status: 201, body: wireOf(row, localeOf(req.headers)) };
    }),
  );

  // Direct API only (no gateway route, ADR-054): live builds never call it.
  registerMockHandler(endpoints.documentRequests.download, req =>
    withCaller<DocumentDownload>(req, user => {
      const row = db.documentRequests.find(r => r.requestId === String(req.path.requestId ?? ''));
      if (!row) {
        return problem(404, 'NOT_FOUND', 'Unknown document request');
      }
      const access = accessStudent(user, row.studentId);
      if (!access.ok) {
        return access.error;
      }
      if (!wireOf(row, 'en').hasReadyPdf) {
        return problem(409, 'DOCUMENT_NOT_READY', 'The requested document PDF is not ready yet.');
      }
      return {
        body: {
          url: `https://files.alarz.edu.lb/documents/${row.requestId}.pdf?sig=mock&exp=600`,
          expiresAt: new Date(Date.now() + 600_000).toISOString(),
          name: `AlArz_${row.type}_${row.requestId}.pdf`,
        },
      };
    }),
  );
}
