// §6p Fees handlers (spec-fees.md #92–#95, spec-screens #30–#32). Students read only. Parents save a card by its gateway
// token and pay: the total is worked out here, the Idempotency-Key replays the first answer, 402 for the declined test
// card, 409 when a fee is already paid.
import { endpoints } from '../../api/endpoints';
import { problem, registerMockHandler } from '../../api/transport/mockRegistry';
import type { FeeItem, PaymentResult, ReceiptLink, SaveCardResponse, SavedCard, StudentFees } from '../../api/types/fees';
import type { FeesSummary } from '../../api/types/home';
import { isExpired } from '../../utils/card';
import { withCaller } from '../auth';
import { mockClock } from '../clock';
import { db, nextId } from '../db';
import type { SeedFee } from '../seed/fees';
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
    totalDue: unpaid.reduce((sum, f) => sum + remainingOf(f), 0),
    nextDueDate: unpaid.map(f => f.dueDate).sort()[0] ?? null,
  };
}

const remainingOf = (f: SeedFee) => f.amount - f.paidAmount;

/** partial: something was paid; overdue: due date passed. Both are the server's words (C42). */
function wireOf(f: SeedFee, locale: 'en' | 'fr' | 'ar'): FeeItem {
  const overdue = f.status === 'unpaid' && f.dueDate < beirutDate();
  return {
    feeId: f.feeId,
    category: f.category,
    title: f.title[locale],
    academicYearCode: '2026-2027',
    amountUsd: f.amount,
    paidAmountUsd: f.paidAmount,
    remainingAmountUsd: remainingOf(f),
    dueDate: f.dueDate,
    status: f.status === 'paid' ? 'paid' : f.paidAmount > 0 ? 'partial' : overdue ? 'overdue' : 'unpaid',
    isOverdue: overdue,
  };
}

/** Which payment a key belonged to: the same key with another request is IDEMPOTENCY_KEY_REUSED. */
const keyPrints = new Map<string, string>();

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
      // Omitted when empty, like the backend ("Omitted if null"): tests catch a `=== null` check.
      const nextDue = unpaid[0]?.dueDate;
      const cards = forParent ? (db.savedCards[user.id] ?? []) : undefined;
      return {
        body: {
          currency: 'USD',
          outstanding: unpaid.reduce((sum, f) => sum + remainingOf(f), 0),
          outstandingCount: unpaid.length,
          ...(nextDue ? { nextDue } : {}),
          // Unpaid first (the next due on top), then the payments, newest first.
          items: [...unpaid, ...paid].map(f => wireOf(f, locale)),
          ...(cards ? { savedCards: cards } : {}),
        },
      };
    }),
  );

  // Direct API only (ADR-054): mock builds answer, live builds never call them.
  registerMockHandler(endpoints.fees.cards, req =>
    withCaller<SavedCard[]>(req, user =>
      user.roles.includes('parent') ? { body: db.savedCards[user.id] ?? [] } : problem(403, 'FORBIDDEN', 'Parents only'),
    ),
  );

  registerMockHandler(endpoints.fees.deleteCard, req =>
    withCaller<void>(req, user => {
      if (!user.roles.includes('parent')) {
        return problem(403, 'FORBIDDEN', 'Parents only');
      }
      const cards = db.savedCards[user.id] ?? [];
      const i = cards.findIndex(c => c.savedCardId === String(req.path.savedCardId ?? ''));
      if (i < 0) {
        return problem(404, 'NOT_FOUND', 'Unknown card');
      }
      const [gone] = cards.splice(i, 1);
      if (gone?.isDefault && cards[0]) {
        cards[0].isDefault = true;
      }
      return { status: 204, body: undefined };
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
      if (brand !== 'visa' && brand !== 'mastercard') {
        return problem(400, 'UNSUPPORTED_CARD_BRAND', 'Only Visa and Mastercard saved cards are supported.');
      }
      const cards = (db.savedCards[user.id] ??= []);
      if (cards.some(c => c.brand === brand && c.last4 === last4)) {
        return problem(409, 'CARD_ALREADY_SAVED', 'This card is already saved to your account.');
      }
      const makeDefault = req.body?.setAsDefault === true || cards.length === 0;
      if (makeDefault) {
        cards.forEach(c => (c.isDefault = false));
      }
      const card = {
        savedCardId: nextId('card'),
        brand,
        last4,
        expMonth: Number(month),
        expYear: Number(year),
        cardholderName: String(req.body?.cardholderName ?? '').trim() || user.fullName,
        isDefault: makeDefault,
      };
      cards.push(card);
      return { status: 201, body: card };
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
        if (!key || key.length > 128) {
          return problem(400, 'IDEMPOTENCY_KEY_REQUIRED', 'Idempotency-Key header is required and must be 1 to 128 characters.');
        }
        const scope = key ? `${user.id}|POST|/students/${student.id}/payments|${key}` : undefined;
        const print = JSON.stringify([req.body?.savedCardId, ...[...(Array.isArray(req.body?.feeIds) ? req.body.feeIds : [])].map(String).sort()]);
        if (scope && keyPrints.has(scope) && keyPrints.get(scope) !== print) {
          return problem(409, 'IDEMPOTENCY_KEY_REUSED', 'Idempotency-Key was already used with a different payment request.');
        }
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
        if (card.last4 === DECLINED_LAST4 || isExpired(card.expMonth, card.expYear, beirutDate())) {
          return problem(402, 'PAYMENT_DECLINED', 'The bank declined the card');
        }
        const paidBefore = new Map(fees.map(f => [f.feeId, f.paidAmount]));
        const receiptId = nextReceiptId();
        const paidAt = mockClock.now().toISOString();
        for (const f of fees) {
          Object.assign(f, { status: 'paid', paidAmount: f.amount, paidOn: beirutDate(), receiptId, method: 'card' });
        }
        const amount = fees.reduce((sum, f) => sum + (f.amount - paidBefore.get(f.feeId)!), 0);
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
          keyPrints.set(scope, print);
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
