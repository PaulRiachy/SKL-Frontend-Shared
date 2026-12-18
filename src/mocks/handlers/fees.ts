// §6p Fees handlers (spec-fees.md #92–#95, spec-screens #30–#32). Students read only. Parents save a card by its gateway
// token and pay: the total is worked out here, the Idempotency-Key replays the first answer, 402 for the declined test
// card, 409 when a fee is already paid.
import { endpoints } from '../../api/endpoints';
import { problem, registerMockHandler } from '../../api/transport/mockRegistry';
import type { PaymentResult, ReceiptLink, SaveCardResponse, StudentFees } from '../../api/types/fees';
import type { FeesSummary } from '../../api/types/home';
import { isExpired } from '../../utils/card';
import { withCaller } from '../auth';
import { mockClock } from '../clock';
import { db, nextId } from '../db';
import { listOrEmpty } from '../scenarios';
import { accessStudent, localeOf } from './access';
import { beirutDate } from './home';

const RECEIPT_LINK_TTL_MS = 10 * 60_000;
/** services/cardGateway: tok_mock_<brand>_<last4>_<yyyymm>. */
const MOCK_TOKEN = /^tok_mock_([a-z]+)_(\d{4})_(\d{4})(\d{2})$/;
/** 4000 0000 0000 0002: saves fine, then the bank refuses it. */
const DECLINED_LAST4 = '0002';

/** The Home banner, from the same rows as #92 (C26). */
export function feesSummaryOf(studentId: string): FeesSummary {
  const unpaid = db.fees.filter(f => f.studentId === studentId && f.status === 'unpaid');
  return {
    totalDue: unpaid.reduce((sum, f) => sum + f.amount, 0),
    nextDueDate: unpaid.map(f => f.dueDate).sort()[0] ?? null,
  };
}

const referenceOf = (receiptId: string) => receiptId.replace('rcpt-', 'ARZ-FO-');

function nextReceiptId(): string {
  let n = 1112; // the spec's example
  while (db.fees.some(f => f.receiptId === `rcpt-${n}`)) {
    n += 1;
  }
  return `rcpt-${n}`;
}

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

  registerMockHandler(endpoints.fees.saveCard, req =>
    withCaller<SaveCardResponse>(req, user => {
      if (!user.roles.includes('parent')) {
        return problem(403, 'FORBIDDEN', 'Parents only');
      }
      const token = MOCK_TOKEN.exec(String(req.body?.gatewayToken ?? ''));
      if (!token) {
        return problem(400, 'INVALID_FIELDS', 'gatewayToken is not valid', { gatewayToken: ['Unknown token'] });
      }
      const [, brand, last4, year, month] = token;
      const cards = (db.savedCards[user.id] ??= []);
      const expiry = { expiryMonth: Number(month), expiryYear: Number(year) };
      let card = cards.find(c => c.brand === brand && c.last4 === last4);
      if (card) {
        Object.assign(card, expiry);
      } else {
        card = { savedCardId: nextId('card'), brand, last4, ...expiry, isDefault: cards.length === 0 };
        cards.push(card);
      }
      return { status: 201, body: { savedCardId: card.savedCardId, brand, last4 } };
    }),
  );

  registerMockHandler(
    endpoints.fees.pay,
    req =>
      withCaller<PaymentResult>(req, user => {
        if (!user.roles.includes('parent')) {
          return problem(403, 'FORBIDDEN', 'Parents only');
        }
        const access = accessStudent(user, String(req.path.studentId ?? ''));
        if (!access.ok) {
          return access.error;
        }
        const { student } = access;
        const key = req.headers['idempotency-key'];
        const scope = key ? `${user.id}|POST|/students/${student.id}/payments|${key}` : undefined;
        const replay = scope ? db.idempotency[scope] : undefined;
        if (replay) {
          return { status: replay.status, body: replay.body as PaymentResult };
        }
        const ids = [...new Set(Array.isArray(req.body?.feeIds) ? req.body.feeIds.map(String) : [])];
        const fees = db.fees.filter(f => f.studentId === student.id && ids.includes(f.feeId));
        const card = db.savedCards[user.id]?.find(c => c.savedCardId === req.body?.savedCardId);
        if (ids.length === 0 || fees.length !== ids.length || !card) {
          return problem(400, 'INVALID_FIELDS', 'feeIds and savedCardId are required');
        }
        if (fees.some(f => f.status === 'paid')) {
          return problem(409, 'ALREADY_PAID', 'One of these fees is already paid');
        }
        if (card.last4 === DECLINED_LAST4 || isExpired(card.expiryMonth, card.expiryYear, beirutDate())) {
          return problem(402, 'PAYMENT_DECLINED', 'The bank declined the card');
        }
        const receiptId = nextReceiptId();
        const paidAt = mockClock.now().toISOString();
        for (const f of fees) {
          Object.assign(f, { status: 'paid', paidOn: beirutDate(), receiptId, method: 'card' });
        }
        const amount = fees.reduce((sum, f) => sum + f.amount, 0);
        db.studentStats[student.id]?.recentActivity.unshift({
          type: 'payment',
          title: `Payment received · $${amount.toLocaleString('en-US')}`,
          at: paidAt,
        });
        const body: PaymentResult = {
          receiptId,
          referenceCode: referenceOf(receiptId),
          amount,
          status: 'paid',
          paidAt,
          receiptEmailSentTo: user.email,
        };
        if (scope) {
          db.idempotency[scope] = { status: 201, body };
        }
        return { status: 201, body };
      }),
    { onErrorScenario: () => problem(402, 'PAYMENT_DECLINED', 'The bank declined the card') },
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
      const reference = referenceOf(receiptId);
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
