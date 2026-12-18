// Idempotency-Key (spec §1.2: hand-ins, payments, signatures, message sends).
// The key must stay the same for every attempt of ONE user action (re-tap, retry after an error),
// so screens hold it with `useIdempotencyKey()` and pass it to the mutation. `api.call` generates one
// only as a fallback, and always reuses it for its own 401 retry.
import { useCallback, useRef, useState } from 'react';

interface CryptoLike {
  randomUUID?: () => string;
  getRandomValues?: <T extends Uint8Array>(array: T) => T;
}

function randomBytes(n: number): Uint8Array {
  const bytes = new Uint8Array(n);
  const c = (globalThis as { crypto?: CryptoLike }).crypto;
  if (c?.getRandomValues) {
    return c.getRandomValues(bytes);
  }
  // Fallback: keys need to be unique, not secret.
  for (let i = 0; i < n; i++) {
    bytes[i] = Math.floor(Math.random() * 256);
  }
  return bytes;
}

/** RFC 4122 version 4 UUID. */
export function newIdempotencyKey(): string {
  const c = (globalThis as { crypto?: CryptoLike }).crypto;
  if (c?.randomUUID) {
    return c.randomUUID();
  }
  const b = randomBytes(16);
  /* eslint-disable no-bitwise -- RFC 4122 version and variant bits */
  b[6] = (b[6] & 0x0f) | 0x40; // version 4
  b[8] = (b[8] & 0x3f) | 0x80; // variant 10xx
  /* eslint-enable no-bitwise */
  const hex = Array.from(b, x => x.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/**
 * One key per user action. Pass `key` to the mutation (`idempotencyKey`), call `rotate()` after
 * success (or when the form is reset), so the next action gets a new key.
 */
export function useIdempotencyKey(): { key: string; rotate: () => void } {
  const [key, setKey] = useState(newIdempotencyKey);
  const rotate = useCallback(() => setKey(newIdempotencyKey()), []);
  return { key, rotate };
}

/**
 * For a hook that sends a body built by a form: the same body gets the same key (a re-tap or a retry after an
 * error is one action), a changed body gets a new one. Call `keyFor(body)` inside `mutationFn`.
 */
export function useAttemptKey(): (body: unknown) => string {
  const last = useRef<{ print: string; key: string } | null>(null);
  return useCallback((body: unknown) => {
    const print = JSON.stringify(body);
    if (last.current?.print !== print) {
      last.current = { print, key: newIdempotencyKey() };
    }
    return last.current.key;
  }, []);
}
