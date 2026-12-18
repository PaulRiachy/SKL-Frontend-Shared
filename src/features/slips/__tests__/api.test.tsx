// C26: §6q permission slips against the mock backend (spec #96 #97, spec-screens #42 #43).
import { act } from 'react-test-renderer';
import { api } from '../../../api/client';
import { endpoints } from '../../../api/endpoints';
import { qk } from '../../../api/queryKeys';
import type { SlipResponseRequest } from '../../../api/types/slips';
import { mockClock } from '../../../mocks/clock';
import { DEMO_LOGINS } from '../../../mocks/seed/people';
import { setMockScenario } from '../../../mocks/scenarios';
import { renderHook, setupMockBackend, signInAs, waitFor } from '../../../mocks/__testutils__/mockApi';
import { useRespondSlip, useStudentSlips } from '../api';

setupMockBackend();

const list = (studentId = 'stu-1041') => api.call(endpoints.slips.forStudent, { path: { studentId } });
const answer = (slipId: string, body: SlipResponseRequest, studentId = 'stu-1041') =>
  api.call(endpoints.slips.respond, { path: { slipId }, query: { studentId }, body });
const SIGN: SlipResponseRequest = { decision: 'signed', signerName: 'Fadi Haddad', confirmedConsent: true };
const pendingBadge = async () => {
  const badges = await api.call(endpoints.config.badges, { query: { studentId: 'stu-1041' } });
  return (badges as { pendingSlips: number }).pendingSlips;
};

describe('useStudentSlips', () => {
  it('pending slips first by deadline; empty values are left out', async () => {
    await signInAs(DEMO_LOGINS.parent);
    const h = await renderHook(() => useStudentSlips('stu-1041', 'en'));
    await waitFor(() => expect(h.current().isSuccess).toBe(true));
    const data = h.current().data!;
    expect(data.pendingCount).toBe(2);
    expect(data.items.map(s => s.slipId)).toEqual(['slip-s2', 'slip-s1']);
    expect(data.items[1]).toEqual({
      slipId: 'slip-s1',
      title: 'EB9 field trip — National Museum of Beirut',
      eventWindow: 'Wed 9 Dec · 08:30–13:30',
      details: expect.any(String),
      fee: 15,
      deadline: '2026-12-04',
      status: 'pending',
      isPastDeadline: false,
    });
    expect((await list('stu-3188')).items.map(s => s.status)).toEqual(['pending', 'signed']);
  });

  it('parents only, their own children only; empty scenario', async () => {
    await signInAs(DEMO_LOGINS.student);
    await expect(list()).rejects.toMatchObject({ status: 403 });
    await signInAs(DEMO_LOGINS.parent);
    await expect(list('stu-9999')).rejects.toMatchObject({ status: 403, code: 'NOT_LINKED' });
    setMockScenario('empty');
    expect(await list()).toEqual({ pendingCount: 0, items: [] });
  });
});

describe('slips.respond', () => {
  it('signing a paid slip adds its unpaid fee; the badge and Home follow', async () => {
    await signInAs(DEMO_LOGINS.parent);
    expect(await pendingBadge()).toBe(2);
    const res = await answer('slip-s1', SIGN);
    expect(res).toEqual({
      status: 'signed',
      signedAt: expect.any(String),
      signedBy: 'Fadi Haddad',
      createdFee: { feeId: expect.any(String), title: 'National Museum of Beirut', amountUsd: 15, dueDate: '2026-12-04', status: 'unpaid' },
    });
    const fees = await api.call(endpoints.fees.forStudent, { path: { studentId: 'stu-1041' } });
    expect(fees).toMatchObject({ outstanding: 1785, outstandingCount: 3 });
    expect(fees.items.find(f => f.feeId === res.createdFee?.feeId)).toMatchObject({ title: 'National Museum of Beirut', category: 'activity', amountUsd: 15, remainingAmountUsd: 15 });
    expect((await list()).items.find(s => s.slipId === 'slip-s1')).toMatchObject({ status: 'signed', signedBy: 'Fadi Haddad', feeId: res.createdFee?.feeId });
    expect(await pendingBadge()).toBe(1);
    const home = await api.call(endpoints.home.student, { path: { studentId: 'stu-1041' } });
    expect(home.forChild?.find(i => i.type === 'permissionSlip')).toMatchObject({ count: 1 });
  });

  it('a free slip and a declined one create no fee', async () => {
    await signInAs(DEMO_LOGINS.parent);
    expect(await answer('slip-s2', SIGN)).not.toHaveProperty('createdFee');
    expect(await answer('slip-s1', { decision: 'declined' })).toMatchObject({ status: 'declined' });
    expect(await list()).toBeDefined();;
    expect((await api.call(endpoints.fees.forStudent, { path: { studentId: 'stu-1041' } })).outstanding).toBe(1770);
    const home = await api.call(endpoints.home.student, { path: { studentId: 'stu-1041' } });
    expect(home.forChild?.some(i => i.type === 'permissionSlip')).toBe(false);
  });

  it('400 without consent or a name, 404 for another child, 409 twice, 422 past the deadline', async () => {
    await signInAs(DEMO_LOGINS.parent);
    await expect(answer('slip-s1', { ...SIGN, signerName: '  ' } as SlipResponseRequest)).rejects.toMatchObject({ status: 400 });
    await expect(answer('slip-s1', { decision: 'signed', signerName: 'F' } as SlipResponseRequest)).rejects.toMatchObject({ status: 400 });
    await expect(answer('slip-s3', SIGN)).rejects.toMatchObject({ status: 404 });
    await answer('slip-s1', SIGN);
    await expect(answer('slip-s1', { decision: 'declined' })).rejects.toMatchObject({ status: 409, code: 'ALREADY_ANSWERED' });
    // The last day still counts.
    mockClock.set('2026-11-30T10:00:00Z');
    await signInAs(DEMO_LOGINS.parent);
    expect(await pendingBadge()).toBe(1);
    mockClock.set('2026-12-01T10:00:00Z');
    await signInAs(DEMO_LOGINS.parent);
    await expect(answer('slip-s2', SIGN)).rejects.toMatchObject({ status: 422, code: 'PAST_DEADLINE' });
    expect(await pendingBadge()).toBe(0);
  });

  it('useRespondSlip refreshes slips, fees and the calendar, also when the slip was answered meanwhile', async () => {
    await signInAs(DEMO_LOGINS.parent);
    const onError = jest.fn();
    const h = await renderHook(() => useRespondSlip('stu-1041', { onError }));
    const invalidate = jest.spyOn(h.client, 'invalidateQueries');
    await act(async () => {
      await h.current().mutateAsync({ slipId: 'slip-s1', response: SIGN });
    });
    for (const queryKey of [qk.slips.all, qk.fees.all, qk.calendar.all]) {
      expect(invalidate).toHaveBeenCalledWith({ queryKey });
    }
    invalidate.mockClear();
    await act(async () => {
      await h.current().mutateAsync({ slipId: 'slip-s1', response: SIGN }).catch(() => undefined);
    });
    expect(onError).toHaveBeenCalledTimes(1);
    expect(invalidate).toHaveBeenCalledWith({ queryKey: qk.slips.all });
  });
});
