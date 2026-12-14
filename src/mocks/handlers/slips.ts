// §6q Permission slips handlers (spec-parent-services.md #96 #97, spec-screens #42 #43). Parents only. Signing a paid
// slip adds its unpaid fee in the same step (due on the slip's deadline). 409 already answered, 422 past the deadline.
import { endpoints } from '../../api/endpoints';
import { problem, registerMockHandler } from '../../api/transport/mockRegistry';
import type { SlipResponseResult, StudentSlips } from '../../api/types/slips';
import { withCaller } from '../auth';
import { mockClock } from '../clock';
import { db, nextId } from '../db';
import { listOrEmpty } from '../scenarios';
import type { SeedSlip } from '../seed/slips';
import { accessStudent, localeOf } from './access';
import { beirutDate } from './home';

/** Slips the parent can still answer, the nearest deadline first. Also the badge and the Home row. */
export function pendingSlipsOf(studentId: string): SeedSlip[] {
  const today = beirutDate();
  return db.slips
    .filter(s => s.studentId === studentId && s.status === 'pending' && s.deadline >= today)
    .sort((a, b) => a.deadline.localeCompare(b.deadline));
}

export function registerSlipsHandlers(): void {
  registerMockHandler(endpoints.slips.forStudent, req =>
    withCaller<StudentSlips>(req, user => {
      if (!user.roles.includes('parent')) {
        return problem(403, 'FORBIDDEN', 'Parents only');
      }
      const access = accessStudent(user, String(req.path.studentId ?? ''));
      if (!access.ok) {
        return access.error;
      }
      const locale = localeOf(req.headers);
      const rows = listOrEmpty(req, db.slips.filter(s => s.studentId === access.student.id));
      const waiting = rows.filter(s => s.status === 'pending').sort((a, b) => a.deadline.localeCompare(b.deadline));
      const answered = rows
        .filter(s => s.status !== 'pending')
        .sort((a, b) => (b.signedAt ?? '').localeCompare(a.signedAt ?? ''));
      return {
        body: {
          pendingCount: rows.length ? pendingSlipsOf(access.student.id).length : 0,
          items: [...waiting, ...answered].map(s => ({
            slipId: s.slipId,
            title: s.title[locale],
            eventWindow: s.eventWindow[locale],
            details: s.details[locale],
            fee: s.fee,
            deadline: s.deadline,
            status: s.status,
            signedAt: s.signedAt,
            signedBy: s.signedBy,
            feeId: s.feeId,
          })),
        },
      };
    }),
  );

  registerMockHandler(
    endpoints.slips.respond,
    req =>
      withCaller<SlipResponseResult>(req, user => {
        if (!user.roles.includes('parent')) {
          return problem(403, 'FORBIDDEN', 'Parents only');
        }
        const access = accessStudent(user, req.query.studentId ? String(req.query.studentId) : undefined);
        if (!access.ok) {
          return access.error;
        }
        const slip = db.slips.find(s => s.slipId === String(req.path.slipId ?? '') && s.studentId === access.student.id);
        if (!slip) {
          return problem(404, 'NOT_FOUND', 'Unknown slip');
        }
        const body = req.body;
        if (body?.decision !== 'signed' && body?.decision !== 'declined') {
          return problem(400, 'VALIDATION', 'decision must be signed or declined');
        }
        const signer = body.decision === 'signed' && typeof body.signerName === 'string' ? body.signerName.trim() : '';
        if (body.decision === 'signed' && (!signer || body.confirmedConsent !== true)) {
          return problem(400, 'VALIDATION', 'signerName and confirmedConsent are required to sign');
        }
        if (slip.status !== 'pending') {
          return problem(409, 'SLIP_ALREADY_ANSWERED', 'This slip is already answered');
        }
        if (slip.deadline < beirutDate()) {
          return problem(422, 'SLIP_DEADLINE_PASSED', 'The deadline has passed');
        }
        slip.status = body.decision;
        slip.signedAt = mockClock.now().toISOString();
        slip.signedBy = signer || user.fullName;
        let createdFee: SlipResponseResult['createdFee'] = null;
        if (body.decision === 'signed' && slip.fee) {
          slip.feeId = nextId('fee-trip');
          db.fees.push({
            feeId: slip.feeId,
            studentId: slip.studentId,
            category: 'activities',
            title: slip.feeTitle ?? slip.title,
            detail: { en: 'Trip fee', fr: 'Frais de sortie', ar: 'رسم الرحلة' },
            amount: slip.fee,
            dueDate: slip.deadline,
            status: 'unpaid',
            paidOn: null,
            receiptId: null,
            method: null,
          });
          createdFee = { feeId: slip.feeId, amount: slip.fee, dueDate: slip.deadline, status: 'unpaid' };
        }
        return { body: { status: body.decision, signedAt: slip.signedAt, createdFee } };
      }),
    { onErrorScenario: () => problem(409, 'SLIP_ALREADY_ANSWERED', 'This slip is already answered') },
  );
}
