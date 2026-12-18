// C26: saving a card and paying (spec #93 #94, spec-screens #31) against the mock backend.
import { act } from 'react-test-renderer';
import { api } from '../../../api/client';
import { endpoints } from '../../../api/endpoints';
import { AppError } from '../../../api/errors';
import { db } from '../../../mocks/db';
import { DEMO_LOGINS } from '../../../mocks/seed/people';
import { renderHook, setupMockBackend, signInAs } from '../../../mocks/__testutils__/mockApi';
import { TEST_CARDS } from '../../../services/cardGateway';
import { usePayFees, useSaveCard } from '../api';

setupMockBackend();
afterEach(() => jest.restoreAllMocks());

const OMAR = { path: { studentId: 'stu-1041' } };
const pay = (body: { feeIds: string[]; savedCardId: string }, idempotencyKey?: string) =>
  api.call(endpoints.fees.pay, { ...OMAR, body, idempotencyKey });

/** Settles either way, inside act. */
async function settle<T>(run: () => Promise<T>): Promise<{ data?: T; error?: unknown }> {
  let out: { data?: T; error?: unknown } = {};
  await act(async () => {
    out = await run().then(
      data => ({ data }),
      error => ({ error }),
    );
  });
  return out;
}

describe('fees.pay', () => {
  it('pays, with the total worked out by the server; fees, Home and the calendar agree', async () => {
    await signInAs(DEMO_LOGINS.parent);
    expect(await pay({ feeIds: ['fee-0', 'fee-1'], savedCardId: 'card-4242' })).toEqual({
      receiptId: 'rcpt-1112',
      referenceCode: 'ARZ-FO-1112',
      amount: 1770,
      status: 'paid',
      paidAt: expect.any(String),
      receiptEmailSentTo: DEMO_LOGINS.parent,
    });
    const fees = await api.call(endpoints.fees.forStudent, OMAR);
    expect(fees).toMatchObject({ outstanding: 0, outstandingCount: 0 });
    expect(fees).not.toHaveProperty('nextDue');
    expect(fees.items.find(f => f.feeId === 'fee-1')).toMatchObject({ status: 'paid', paidAmountUsd: 440, remainingAmountUsd: 0, isOverdue: false });
    const home = await api.call(endpoints.home.student, OMAR);
    expect(home.feesSummary).toEqual({ totalDue: 0, nextDueDate: null });
    expect(home.recentActivity?.[0]).toMatchObject({ type: 'payment' });
    const calendar = await api.call(endpoints.calendar.range, { query: { from: '2026-11-01', to: '2026-12-31', studentId: 'stu-1041' } });
    expect(calendar.items.some(i => i.type === 'feeDue')).toBe(false);
    await expect(api.call(endpoints.fees.receipt, { path: { receiptId: 'rcpt-1112' } })).resolves.toMatchObject({ name: 'AlArz_Receipt_ARZ-FO-1112.pdf' });
  });

  it('the same Idempotency-Key answers the first payment again; another key gets 409', async () => {
    await signInAs(DEMO_LOGINS.parent);
    const body = { feeIds: ['fee-1'], savedCardId: 'card-4242' };
    const first = await pay(body, 'k-1');
    await expect(pay(body, 'k-1')).resolves.toEqual(first);
    await expect(pay(body, 'k-2')).rejects.toMatchObject({ status: 409, code: 'ALREADY_PAID' });
  });

  it('a key used for another request is refused', async () => {
    await signInAs(DEMO_LOGINS.parent);
    await pay({ feeIds: ['fee-1'], savedCardId: 'card-4242' }, 'k-1');
    await expect(pay({ feeIds: ['fee-0'], savedCardId: 'card-4242' }, 'k-1')).rejects.toMatchObject({ status: 409, code: 'IDEMPOTENCY_KEY_REUSED' });
  });

  it('a part paid fee settles what is left', async () => {
    await signInAs(DEMO_LOGINS.parent);
    expect((await pay({ feeIds: ['fee-1'], savedCardId: 'card-4242' })).amount).toBe(320);
  });

  it("refuses a student, another child's fee, an unknown card and an empty list", async () => {
    await signInAs(DEMO_LOGINS.student);
    await expect(pay({ feeIds: ['fee-1'], savedCardId: 'card-4242' })).rejects.toMatchObject({ status: 403 });
    await signInAs(DEMO_LOGINS.parent);
    await expect(pay({ feeIds: ['fee-4'], savedCardId: 'card-4242' })).rejects.toMatchObject({ status: 400 });
    await expect(pay({ feeIds: ['fee-1'], savedCardId: 'card-x' })).rejects.toMatchObject({ status: 400 });
    await expect(pay({ feeIds: [], savedCardId: 'card-4242' })).rejects.toMatchObject({ status: 400 });
  });
});

describe('useSaveCard', () => {
  it('sends only the token, never the number or the CVC', async () => {
    await signInAs(DEMO_LOGINS.parent);
    const call = jest.spyOn(api, 'call');
    const h = await renderHook(() => useSaveCard());
    const { data } = await settle(() => h.current().save({ number: TEST_CARDS.declined, expiry: '03/29', cvc: '987' }, { cardholderName: 'Fadi Haddad', setAsDefault: true }));
    expect(data).toMatchObject({ brand: 'visa', last4: '0002', cardholderName: 'Fadi Haddad', isDefault: true });
    const sent = JSON.stringify(call.mock.calls.map(c => c[1]));
    expect(sent).toContain('tok_mock_visa_0002_202903');
    expect(sent).not.toMatch(/4000|987/);
    // submittedAt is a wall-clock time (it can contain "987"): only the data and variables matter.
    expect(JSON.stringify(h.client.getMutationCache().getAll().map(m => ({ ...m.state, submittedAt: 0 })))).not.toMatch(/4000|987/);
    const fees = await api.call(endpoints.fees.forStudent, OMAR);
    expect(fees.savedCards).toHaveLength(2);
    expect(fees.savedCards?.[1]).toMatchObject({ last4: '0002', expMonth: 3, expYear: 2029, isDefault: true });
    // setAsDefault moved the default to the new card.
    expect(fees.savedCards?.[0].isDefault).toBe(false);
  });
});

describe('saving a card (contract rules)', () => {
  const save = (number: string) => {
    const h = renderHook(() => useSaveCard());
    return h.then(r => settle(() => r.current().save({ number, expiry: '03/29', cvc: '123' })));
  };

  it('Visa and Mastercard only; the same card twice is 409', async () => {
    await signInAs(DEMO_LOGINS.parent);
    expect((await save('3782 822463 10005')).error).toMatchObject({ status: 400, code: 'UNSUPPORTED_CARD_BRAND' });
    expect((await save('4242 4242 4242 4242')).error).toMatchObject({ status: 409, code: 'CARD_ALREADY_SAVED' });
    expect((await save('5555 5555 5555 4444')).data).toMatchObject({ brand: 'mastercard', last4: '4444', isDefault: false });
  });
});

describe('usePayFees', () => {
  const body = { feeIds: ['fee-1'], savedCardId: 'card-4242' };
  const keysOf = (spy: jest.SpyInstance) =>
    spy.mock.calls.filter(c => c[0] === endpoints.fees.pay).map(c => (c[1] as { idempotencyKey: string }).idempotencyKey);

  it('keeps the key after a timeout, so a payment that went through is not made twice', async () => {
    await signInAs(DEMO_LOGINS.parent);
    const real = api.call;
    let lost = true;
    const spy = jest.spyOn(api, 'call').mockImplementation((async (entry: never, args: never) => {
      const res = await (real as (...a: never[]) => Promise<unknown>)(entry, args);
      if ((entry as unknown) === endpoints.fees.pay && lost) {
        lost = false; // the server paid, the answer never arrived
        throw new AppError({ kind: 'timeout' });
      }
      return res;
    }) as never);
    const h = await renderHook(() => usePayFees('stu-1041'));
    expect((await settle(() => h.current().mutateAsync(body))).error).toMatchObject({ kind: 'timeout' });
    expect((await settle(() => h.current().mutateAsync(body))).data).toMatchObject({ amount: 320, receiptId: 'rcpt-1112' });
    const keys = keysOf(spy);
    expect(keys).toHaveLength(2);
    expect(keys[0]).toBe(keys[1]);
    expect(db.fees.filter(f => f.receiptId === 'rcpt-1112')).toHaveLength(1);
  });

  /** Answers the next payments with these errors; `after` = the server handled the request first. */
  function failPayments(...plan: { error: AppError; after?: boolean }[]) {
    const real = api.call;
    return jest.spyOn(api, 'call').mockImplementation((async (entry: never, args: never) => {
      const step = (entry as unknown) === endpoints.fees.pay ? plan.shift() : undefined;
      if (step && !step.after) {
        throw step.error;
      }
      const res = await (real as (...a: never[]) => Promise<unknown>)(entry, args);
      if (step) {
        throw step.error;
      }
      return res;
    }) as never);
  }
  const timeout = new AppError({ kind: 'timeout' });

  it('keeps the key when a refusal follows an unknown outcome, also after leaving the screen', async () => {
    await signInAs(DEMO_LOGINS.parent);
    const spy = failPayments({ error: timeout, after: true }, { error: new AppError({ kind: 'http', status: 429 }) });
    const h = await renderHook(() => usePayFees('stu-1041'));
    await settle(() => h.current().mutateAsync(body));
    await settle(() => h.current().mutateAsync(body));
    h.unmount();
    const again = await renderHook(() => usePayFees('stu-1041'));
    expect((await settle(() => again.current().mutateAsync(body))).data).toMatchObject({ receiptId: 'rcpt-1112' });
    expect(new Set(keysOf(spy)).size).toBe(1);
    expect(keysOf(spy)).toHaveLength(3);
  });

  it('another card after an unknown outcome: asks the server first and does not pay a paid fee', async () => {
    await signInAs(DEMO_LOGINS.parent);
    db.savedCards['u-201'].push({ savedCardId: 'card-2', brand: 'visa', last4: '1111', expMonth: 1, expYear: 2030, cardholderName: 'Fadi Haddad', isDefault: false });
    const spy = failPayments({ error: timeout, after: true });
    const h = await renderHook(() => usePayFees('stu-1041'));
    await settle(() => h.current().mutateAsync(body));
    const { error } = await settle(() => h.current().mutateAsync({ feeIds: ['fee-0', 'fee-1'], savedCardId: 'card-2' }));
    expect(error).toMatchObject({ status: 409, code: 'ALREADY_PAID' });
    expect(keysOf(spy)).toHaveLength(1);
    expect(db.fees.find(f => f.feeId === 'fee-0')?.status).toBe('unpaid');
  });

  it('takes a new key after a declined card', async () => {
    await signInAs(DEMO_LOGINS.parent);
    db.savedCards['u-201'].push({ savedCardId: 'card-bad', brand: 'visa', last4: '0002', expMonth: 1, expYear: 2030, cardholderName: 'Fadi Haddad', isDefault: false });
    const spy = jest.spyOn(api, 'call');
    const h = await renderHook(() => usePayFees('stu-1041'));
    const bad = { feeIds: ['fee-1'], savedCardId: 'card-bad' };
    for (let i = 0; i < 2; i++) {
      expect((await settle(() => h.current().mutateAsync(bad))).error).toMatchObject({ status: 402, code: 'PAYMENT_DECLINED' });
    }
    const keys = keysOf(spy);
    expect(new Set(keys).size).toBe(2);
    expect(db.fees.find(f => f.feeId === 'fee-1')?.status).toBe('unpaid');
  });
});

it('an expired saved card is declined', async () => {
  await signInAs(DEMO_LOGINS.parent);
  Object.assign(db.savedCards['u-201'][0], { expMonth: 10, expYear: 2026 });
  await expect(pay({ feeIds: ['fee-1'], savedCardId: 'card-4242' })).rejects.toMatchObject({ status: 402 });
});
