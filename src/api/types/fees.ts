// §6p Fees and payments (docs/reference/spec-fees.md #92–#95, spec-screens.md #30–#32).
import type { IsoDate, IsoInstant, Uuid } from './common';

/** Picks the row icon. The spec only shows "tuition": an unknown category gets the default icon. */
export type FeeCategory = 'tuition' | 'bus' | 'books' | 'activities' | 'other';

export type FeeStatus = 'unpaid' | 'paid';

/** The app pays by card only; the Finance Office records the others in the CMS (spec #31 "Decided"). */
export type PaymentMethod = 'card' | 'bankTransfer' | 'omt' | 'whish' | 'cash';

export interface FeeItem {
  feeId: Uuid;
  category: FeeCategory;
  /** Server label: "Tuition — 2nd instalment". */
  title: string;
  /** Server label: "2026–2027", "EB9 book list". */
  detail?: string | null;
  amount: number;
  dueDate: IsoDate;
  status: FeeStatus;
  /** Paid items only. */
  paidOn?: IsoDate | null;
  /** Paid items with a receipt (#95). */
  receiptId?: Uuid | null;
  method?: PaymentMethod | null;
}

export interface SavedCard {
  savedCardId: Uuid;
  brand: string;
  last4: string;
  expiryMonth: number;
  expiryYear: number;
  isDefault: boolean;
}

/** GET /students/{studentId}/fees. The totals are the server's: never added up on the phone. */
export interface StudentFees {
  currency: 'USD';
  outstanding: number;
  outstandingCount: number;
  /** null when nothing is due. */
  nextDue?: IsoDate | null;
  items: FeeItem[];
  /** Parents only. */
  savedCards?: SavedCard[] | null;
}

/** POST /me/cards, parents. The token comes from the gateway's SDK: card number and CVC never reach the API. */
export interface SaveCardRequest {
  gatewayToken: string;
}

export interface SaveCardResponse {
  savedCardId: Uuid;
  brand: string;
  last4: string;
}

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
  receiptEmailSentTo: string;
}

/** GET /payments/{receiptId}/receipt: a short-lived link to the PDF. */
export interface ReceiptLink {
  url: string;
  expiresAt: IsoInstant;
  /** "AlArz_Receipt_ARZ-FO-1074.pdf" */
  name: string;
}
