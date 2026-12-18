// §6p Fees and payments (docs/reference/spec-fees.md #92–#95, spec-screens.md #30–#32).
import type { IsoDate, IsoInstant, Uuid } from './common';

/** Picks the row icon. An unknown category gets the default icon. */
export type FeeCategory = 'tuition' | 'books' | 'exam' | 'activity' | 'other';

/** `overdue` and `isOverdue` both come from the server (C42). */
export type FeeStatus = 'unpaid' | 'partial' | 'paid' | 'overdue';

/** Not on the wire any more: only the mock keeps how a fee was settled (ADR-054). */
export type PaymentMethod = 'card' | 'bankTransfer' | 'omt' | 'whish' | 'cash';

/** A fee is still to pay while it is not `paid`. */
export const isFeeOpen = (fee: Pick<FeeItem, 'status'>) => fee.status !== 'paid';

export interface FeeItem {
  feeId: Uuid;
  category: FeeCategory;
  /** Server label: "Tuition — 2nd instalment". */
  title: string;
  academicYearCode?: string | null;
  termId?: Uuid | null;
  amountUsd: number;
  paidAmountUsd: number;
  /** What is left to pay: this is what a payment settles. */
  remainingAmountUsd: number;
  dueDate: IsoDate;
  status: FeeStatus;
  isOverdue: boolean;
  createdAt?: IsoInstant | null;
}

export interface SavedCard {
  savedCardId: Uuid;
  brand: string;
  last4: string;
  expMonth: number;
  expYear: number;
  cardholderName: string;
  isDefault: boolean;
}

/** GET /students/{studentId}/fees. The totals are the server's: never added up on the phone. */
export interface StudentFees {
  currency: string;
  outstanding: number;
  outstandingCount: number;
  /** Omitted when nothing is due. */
  nextDue?: IsoDate | null;
  items: FeeItem[];
  /** Parents only. */
  savedCards?: SavedCard[] | null;
}

/** POST /me/cards, parents. The token comes from the gateway's SDK: card number and CVC never reach the API. */
export interface SaveCardRequest {
  gatewayToken: string;
  cardholderName?: string;
  setAsDefault?: boolean;
}

/** Visa and Mastercard only (UNSUPPORTED_CARD_BRAND). */
export type SaveCardResponse = SavedCard;

/** POST /students/{studentId}/payments, parents. Sent with an Idempotency-Key. The server works out the total. */
export interface PayFeesRequest {
  feeIds: Uuid[];
  savedCardId: Uuid;
}

export interface PaymentResult {
  receiptId: Uuid;
  /** "ARZ-FO-1112" */
  referenceCode: string;
  amount: number;
  status: 'paid';
  paidAt: IsoInstant;
  receiptEmailSentTo?: string | null;
}

/** GET /payments/{receiptId}/receipt: a short-lived link to the PDF. */
export interface ReceiptLink {
  url: string;
  expiresAt: IsoInstant;
  /** "AlArz_Receipt_ARZ-FO-1074.pdf" */
  name: string;
}
