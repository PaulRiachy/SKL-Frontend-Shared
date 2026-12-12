// §6p Fees handlers (spec-fees.md #92 #95, spec-screens #30 #32). Students read only; saved cards go to
// parents only. Saving a card and paying (#93, #94): C26.
import { endpoints } from '../../api/endpoints';
import { problem, registerMockHandler } from '../../api/transport/mockRegistry';
import type { ReceiptLink, StudentFees } from '../../api/types/fees';
import { withCaller } from '../auth';
import { mockClock } from '../clock';
import { db } from '../db';
import { listOrEmpty } from '../scenarios';
import { accessStudent, localeOf } from './access';

const RECEIPT_LINK_TTL_MS = 10 * 60_000;

export function registerFeesHandlers(): void {
  registerMockHandler(endpoints.fees.forStudent, req =>
    withCaller<StudentFees>(req, user => {
      const access = accessStudent(user, String(req.path.studentId ?? ''));
      if (!access.ok) {
        return access.error;
      }
      const locale = localeOf(req.headers);
      const rows = listOrEmpty(req, db.fees.filter(f => f.studentId === access.student.id));
      const unpaid = rows.filter(f => f.status === 'unpaid').sort((a, b) => a.dueDate.localeCompare(b.dueDate));
      const paid = rows.filter(f => f.status === 'paid').sort((a, b) => (b.paidOn ?? '').localeCompare(a.paidOn ?? ''));
      const forParent = user.roles.includes('parent') && user.studentId !== access.student.id;
      return {
        body: {
          currency: 'USD',
          outstanding: unpaid.reduce((sum, f) => sum + f.amount, 0),
          outstandingCount: unpaid.length,
          nextDue: unpaid[0]?.dueDate ?? null,
          // Unpaid first (the next due on top), then the payments, newest first.
          items: [...unpaid, ...paid].map(f => ({
            feeId: f.feeId,
            category: f.category,
            title: f.title[locale],
            detail: f.detail[locale],
            amount: f.amount,
            dueDate: f.dueDate,
            status: f.status,
            paidOn: f.paidOn,
            receiptId: f.receiptId,
            method: f.method,
          })),
          savedCards: forParent ? (db.savedCards[user.id] ?? []) : null,
        },
      };
    }),
  );

  registerMockHandler(endpoints.fees.receipt, req =>
    withCaller<ReceiptLink>(req, user => {
      const receiptId = String(req.path.receiptId ?? '');
      const fee = db.fees.find(f => f.receiptId === receiptId);
      if (!fee) {
        return problem(404, 'NOT_FOUND', 'Unknown receipt');
      }
      const access = accessStudent(user, fee.studentId);
      if (!access.ok) {
        return access.error;
      }
      const reference = receiptId.replace('rcpt-', 'ARZ-FO-');
      return {
        body: {
          url: `https://files.alarz.edu.lb/receipts/AlArz_Receipt_${reference}.pdf?sig=mock&exp=600`,
          expiresAt: new Date(mockClock.now().getTime() + RECEIPT_LINK_TTL_MS).toISOString(),
          name: `AlArz_Receipt_${reference}.pdf`,
        },
      };
    }),
  );
}
