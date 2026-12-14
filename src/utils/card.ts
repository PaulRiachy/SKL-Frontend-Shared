// Checks for the card form (#31). A card number only ever goes to the gateway (services/cardGateway): never to our
// API, a log, the query cache or storage.

const digitsOf = (text: string) => text.replace(/\D/g, '');

export type CardBrand = 'visa' | 'mastercard' | 'amex' | 'card';

export function cardBrand(number: string): CardBrand {
  const d = digitsOf(number);
  if (/^4/.test(d)) {
    return 'visa';
  }
  if (/^(5[1-5]|222[1-9]|22[3-9]|2[3-6]|27[01]|2720)/.test(d)) {
    return 'mastercard';
  }
  return /^3[47]/.test(d) ? 'amex' : 'card';
}

/** "4242424242" → "4242 4242 42" (amex: 4-6-5). */
export function formatCardNumber(text: string): string {
  const d = digitsOf(text).slice(0, 19);
  const groups = cardBrand(d) === 'amex' ? [d.slice(0, 4), d.slice(4, 10), d.slice(10, 15)] : (d.match(/.{1,4}/g) ?? []);
  return groups.filter(Boolean).join(' ');
}

/** "0828" → "08/28", "8" → "08". The slash comes with the third digit, so it can be deleted again. */
export function formatExpiry(text: string): string {
  let d = digitsOf(text).slice(0, 4);
  if (/^[2-9]/.test(d)) {
    d = `0${d}`.slice(0, 4);
  }
  return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
}

/** 13–19 digits with a right Luhn check digit. */
export function isCardNumber(text: string): boolean {
  const d = digitsOf(text);
  if (d.length < 13 || d.length > 19) {
    return false;
  }
  let sum = 0;
  for (let i = 0; i < d.length; i++) {
    let n = Number(d[d.length - 1 - i]);
    if (i % 2 === 1) {
      n *= 2;
      if (n > 9) {
        n -= 9;
      }
    }
    sum += n;
  }
  return sum % 10 === 0;
}

/** "08/28" → { month: 8, year: 2028 }, or null. */
export function parseExpiry(text: string): { month: number; year: number } | null {
  const m = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(text.trim());
  return m ? { month: Number(m[1]), year: 2000 + Number(m[2]) } : null;
}

/** A card works until the end of its month. `today` = "2026-11-16". */
export function isExpired(month: number, year: number, today: string): boolean {
  return `${year}-${String(month).padStart(2, '0')}` < today.slice(0, 7);
}

/** 3 digits, 4 for amex. */
export function isCvc(text: string, number: string): boolean {
  return digitsOf(text).length === (cardBrand(number) === 'amex' ? 4 : 3);
}
