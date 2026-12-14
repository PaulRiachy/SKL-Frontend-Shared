// The payment gateway's SDK (#31). STUB: the gateway is not chosen yet (open item O-3). The real SDK replaces
// `tokenizeCard` and very likely brings its own card form and 3-D Secure step. It turns a card into a one-time token;
// only the token goes to our API (POST /me/cards). Outside mock mode the stub refuses: no real card may be typed into it.
import { cardBrand, parseExpiry } from '../utils/card';
import { isMockMode } from '../utils/env';

export interface CardDetails {
  number: string;
  /** "08/28" */
  expiry: string;
  cvc: string;
}

/** Test cards of the mock backend. `declined` can be saved, then answers 402 when paying. */
export const TEST_CARDS = { works: '4242 4242 4242 4242', declined: '4000 0000 0000 0002' } as const;

export class CardGatewayError extends Error {
  constructor() {
    super('No payment gateway');
    Object.setPrototypeOf(this, CardGatewayError.prototype);
    this.name = 'CardGatewayError';
  }
}

export function isCardGatewayReady(): boolean {
  return isMockMode();
}

export async function tokenizeCard({ number, expiry }: CardDetails): Promise<string> {
  const date = parseExpiry(expiry);
  if (!isCardGatewayReady() || !date) {
    throw new CardGatewayError();
  }
  // What a gateway keeps behind its token, so the mock backend can answer with the brand and last4.
  const last4 = number.replace(/\D/g, '').slice(-4);
  return `tok_mock_${cardBrand(number)}_${last4}_${date.year}${String(date.month).padStart(2, '0')}`;
}
