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
    expect(data).toMatchObject({ currency: 'USD', outstanding: 1770, outstandingCount: 2, nextDue: '2026-11-30', savedCards: null });
    expect(data!.items.map(i => i.feeId)).toEqual(['fee-1', 'fee-0', 'fee-2', 'fee-3']);
    expect(data!.items[0]).toEqual({
      feeId: 'fee-1',
      category: 'bus',
      title: 'School bus — 1st term',
      detail: 'Bus 7 · Achrafieh – Sassine – Badaro',
      amount: 320,
      dueDate: '2026-11-30',
      status: 'unpaid',
      paidOn: null,
      receiptId: null,
      method: null,
    });
  });

  it('parent: the same list with the saved cards', async () => {
    await signInAs(DEMO_LOGINS.parent);
    const { data } = await fees('stu-3188');
    expect(data).toMatchObject({ outstanding: 1160, savedCards: [{ last4: '4242' }] });
  });

  it("403 NOT_LINKED for someone else's fees; empty scenario", async () => {
    await signInAs(DEMO_LOGINS.student);
    expect((await fees('stu-3188')).error).toMatchObject({ status: 403, code: 'NOT_LINKED' });
    setMockScenario('empty');
    expect((await fees('stu-1041')).data).toMatchObject({ outstanding: 0, outstandingCount: 0, nextDue: null, items: [] });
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
