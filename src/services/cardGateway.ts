// The payment gateway's SDK (#31). No real gateway is chosen yet (open item O-3). It turns a card into a one-time token;
// only the token goes to our API (POST /me/cards), never the card number or the CVC.
// - Mock mode: a token our mock backend reads (tok_mock_<brand>_<last4>_<yyyymm>).
// - PAYMENT_GATEWAY=sandbox (ADR-071): a token for the backend's SandboxPaymentGateway, which charges nothing. It reads
//   the brand and the digits from the token ("tok_visa_4242"); "tok_decline…" is declined when paying, "tok_3ds_fail…"
//   fails 3-D Secure, "tok_unavailable…" answers 503. Only the last 4 digits leave the phone.
// - Anything else: no gateway, no card form.
import { cardBrand, parseExpiry } from '../utils/card';
import { isMockMode, paymentGateway } from '../utils/env';

export interface CardDetails {
  number: string;
  /** "08/28" */
  expiry: string;
  cvc: string;
}

/** Test cards of the mock backend and the sandbox. `declined` can be saved, then answers 402 when paying. */
export const TEST_CARDS = {
  works: '4242 4242 4242 4242',
  declined: '4000 0000 0000 0002',
  threeDsFails: '4000 0000 0000 3220',
  gatewayDown: '4000 0000 0000 0119',
} as const;

const digits = (number: string) => number.replace(/\D/g, '');

/** Sandbox token prefixes of the test cards that fail (SandboxPaymentGateway). */
const SANDBOX_OUTCOME: Record<string, string> = {
  [digits(TEST_CARDS.declined)]: 'decline_',
  [digits(TEST_CARDS.threeDsFails)]: '3ds_fail_',
  [digits(TEST_CARDS.gatewayDown)]: 'unavailable_',
};

export class CardGatewayError extends Error {
  constructor() {
    super('No payment gateway');
    Object.setPrototypeOf(this, CardGatewayError.prototype);
    this.name = 'CardGatewayError';
  }
}

export function isCardGatewayReady(): boolean {
  return isMockMode() || paymentGateway() === 'sandbox';
}

export async function tokenizeCard({ number, expiry }: CardDetails): Promise<string> {
  const date = parseExpiry(expiry);
  if (!isCardGatewayReady() || !date) {
    throw new CardGatewayError();
  }
  const last4 = digits(number).slice(-4);
  if (!isMockMode()) {
    // No other digits in it: the sandbox takes the card's last 4 from the token's digits.
    return `tok_${SANDBOX_OUTCOME[digits(number)] ?? ''}${cardBrand(number)}_${last4}`;
  }
  // What a gateway keeps behind its token, so the mock backend can answer with the brand and last4.
  return `tok_mock_${cardBrand(number)}_${last4}_${date.year}${String(date.month).padStart(2, '0')}`;
}
