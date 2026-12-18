// C21: §6p fees hooks against the mock backend (spec #92 #95, spec-screens #30 #32).
import { act } from 'react-test-renderer';
import { DEMO_LOGINS } from '../../../mocks/seed/people';
import { setMockScenario } from '../../../mocks/scenarios';
import { renderHook, signInAs, setupMockBackend, waitFor } from '../../../mocks/__testutils__/mockApi';
import { useReceipt, useStudentFees } from '../api';

setupMockBackend();

async function fees(studentId: string) {
  const h = await renderHook(() => useStudentFees(studentId, 'en'));
  await waitFor(() => expect(h.current().isSuccess || h.current().isError).toBe(true));
  return h.current();
}

describe('useStudentFees', () => {
  it('student: totals, unpaid first by due date then payments newest first, no saved cards', async () => {
    await signInAs(DEMO_LOGINS.student);
    const { data } = await fees('stu-1041');
    expect(data).toMatchObject({ currency: 'USD', outstanding: 1770, outstandingCount: 2, nextDue: '2026-11-30' });
    expect(data).not.toHaveProperty('savedCards');
    expect(data!.items.map(i => i.feeId)).toEqual(['fee-1', 'fee-0', 'fee-2', 'fee-3']);
    // Part paid at the office: 120 of 440, so the rest (320) is what a payment settles.
    expect(data!.items[0]).toEqual({
      feeId: 'fee-1',
      category: 'other',
      title: 'School bus — 1st term',
      academicYearCode: '2026-2027',
      amountUsd: 440,
      paidAmountUsd: 120,
      remainingAmountUsd: 320,
      dueDate: '2026-11-30',
      status: 'partial',
      isOverdue: false,
    });
    expect(data!.items[2]).toMatchObject({ feeId: 'fee-2', status: 'paid', paidAmountUsd: 1450, remainingAmountUsd: 0 });
    // No receipt, date or method any more: the backend does not send them (ADR-054).
    expect(data!.items[2]).not.toHaveProperty('receiptId');
  });

  it('parent: the same list with the saved cards', async () => {
    await signInAs(DEMO_LOGINS.parent);
    const { data } = await fees('stu-3188');
    expect(data).toMatchObject({ outstanding: 1160, savedCards: [{ last4: '4242', expMonth: 8, expYear: 2028, cardholderName: 'Fadi Haddad' }] });
    // Maya's art fee is past its date (the mock clock is 16 Nov).
    expect(data!.items.find(i => i.feeId === 'fee-5')).toMatchObject({ status: 'overdue', isOverdue: true });
  });

  it("403 NOT_LINKED for someone else's fees; empty scenario", async () => {
    await signInAs(DEMO_LOGINS.student);
    expect((await fees('stu-3188')).error).toMatchObject({ status: 403, code: 'NOT_LINKED' });
    setMockScenario('empty');
    expect((await fees('stu-1041')).data).toMatchObject({ outstanding: 0, outstandingCount: 0, items: [] });
  });
});

describe('useReceipt', () => {
  it('a signed link; 404 for an unknown receipt; 403 for another family', async () => {
    await signInAs(DEMO_LOGINS.student);
    const h = await renderHook(() => useReceipt());
    await act(async () => {
      await expect(h.current().mutateAsync('rcpt-1074')).resolves.toEqual({
        url: expect.stringMatching(/^https:\/\/.+\.pdf\?sig=/),
        expiresAt: expect.any(String),
        name: 'AlArz_Receipt_ARZ-FO-1074.pdf',
      });
      await expect(h.current().mutateAsync('rcpt-0')).rejects.toMatchObject({ status: 404 });
      await expect(h.current().mutateAsync('rcpt-1222')).rejects.toMatchObject({ status: 403, code: 'NOT_LINKED' });
    });
  });
});
