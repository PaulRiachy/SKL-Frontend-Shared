// §6q Document requests handlers (spec-parent-services.md #101 #102, spec-screens #46 #47). Parents only. The list covers
// all their children, newest first. The server sets the fee. 400 for a bad type, language or number of copies.
import { endpoints } from '../../api/endpoints';
import { problem, registerMockHandler } from '../../api/transport/mockRegistry';
import { MAX_DOCUMENT_COPIES, type CreateDocumentResponse, type DocumentRequests } from '../../api/types/documentRequests';
import { withCaller } from '../auth';
import { db, find, nextId } from '../db';
import { listOrEmpty } from '../scenarios';
import { DOCUMENT_TYPES, PICKUP_HOURS, PROCESSING_NOTE } from '../seed/documentRequests';
import { accessStudent, isLocale, localeOf } from './access';
import { beirutDate } from './home';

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
          documentTypes: DOCUMENT_TYPES,
          requests: listOrEmpty(req, rows).map(r => {
            const student = find.student(r.studentId);
            return { ...r, studentName: student?.fullName ?? '', className: find.class(student?.classId ?? '')?.name ?? '' };
          }),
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
      const info = DOCUMENT_TYPES.find(d => d.type === body?.type);
      const fieldErrors: Record<string, string[]> = {};
      if (!info) {
        fieldErrors.type = ['Unknown document type.'];
      }
      if (!isLocale(body?.language)) {
        fieldErrors.language = ['Must be ar, fr or en.'];
      }
      if (!Number.isInteger(body?.copies) || Number(body?.copies) < 1 || Number(body?.copies) > MAX_DOCUMENT_COPIES) {
        fieldErrors.copies = [`Must be between 1 and ${MAX_DOCUMENT_COPIES}.`];
      }
      if (!body || !info || Object.keys(fieldErrors).length) {
        return problem(400, 'INVALID_FIELDS', 'Bad document request', fieldErrors);
      }
      const requestId = nextId('doc');
      db.documentRequests.unshift({
        requestId,
        studentId: access.student.id,
        type: info.type,
        language: body.language,
        copies: body.copies,
        purpose: body.purpose?.trim() || null,
        feePerCopy: info.feePerCopy,
        status: 'submitted',
        requestedDate: beirutDate(),
      });
      return { status: 201, body: { requestId, status: 'submitted', feePerCopy: info.feePerCopy } };
    }),
  );
}
