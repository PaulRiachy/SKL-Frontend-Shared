import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { newIdempotencyKey, useAttemptKey, useIdempotencyKey } from '../idempotency';

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe('newIdempotencyKey', () => {
  const g = globalThis as { crypto?: unknown };
  const original = g.crypto;
  afterEach(() => {
    g.crypto = original;
  });

  it('uses crypto.randomUUID when present', () => {
    g.crypto = { randomUUID: () => '11111111-1111-4111-8111-111111111111' };
    expect(newIdempotencyKey()).toBe('11111111-1111-4111-8111-111111111111');
  });

  it('falls back to getRandomValues', () => {
    const getRandomValues = jest.fn((a: Uint8Array) => a.fill(0xff));
    g.crypto = { getRandomValues };
    const key = newIdempotencyKey();
    expect(getRandomValues).toHaveBeenCalled();
    expect(key).toMatch(UUID_V4);
  });

  it('falls back to Math.random without crypto (Hermes)', () => {
    g.crypto = undefined;
    const keys = new Set(Array.from({ length: 200 }, () => newIdempotencyKey()));
    expect(keys.size).toBe(200);
    for (const k of keys) {
      expect(k).toMatch(UUID_V4);
    }
  });
});

describe('useIdempotencyKey', () => {
  it('keeps the key across renders and rotates on demand', () => {
    let current: ReturnType<typeof useIdempotencyKey> | undefined;
    function Probe() {
      current = useIdempotencyKey();
      return null;
    }
    let renderer: ReactTestRenderer.ReactTestRenderer | undefined;
    ReactTestRenderer.act(() => {
      renderer = ReactTestRenderer.create(<Probe />);
    });
    const first = current?.key;
    expect(first).toMatch(UUID_V4);
    ReactTestRenderer.act(() => {
      renderer?.update(<Probe />);
    });
    expect(current?.key).toBe(first);
    ReactTestRenderer.act(() => current?.rotate());
    expect(current?.key).not.toBe(first);
    expect(current?.key).toMatch(UUID_V4);
  });
});

describe('useAttemptKey', () => {
  it('keeps the key for the same body and changes it when the body changes', () => {
    let keyFor!: (body: unknown) => string;
    function Probe() {
      keyFor = useAttemptKey();
      return null;
    }
    ReactTestRenderer.act(() => {
      ReactTestRenderer.create(<Probe />);
    });
    const a = keyFor({ title: 'x', due: '2026-12-20' });
    expect(keyFor({ title: 'x', due: '2026-12-20' })).toBe(a);
    expect(keyFor({ title: 'y', due: '2026-12-20' })).not.toBe(a);
  });
});
