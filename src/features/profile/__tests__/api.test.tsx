// C21/C28: §6r student profile hooks against the mock backend (spec #103–#106, spec-screens #33 #40 #41).
import { act } from 'react-test-renderer';
import { api } from '../../../api/client';
import { endpoints } from '../../../api/endpoints';
import { AppError } from '../../../api/errors';
import { qk } from '../../../api/queryKeys';
import type { AddPickupRequest } from '../../../api/types/profiles';
import { DEMO_LOGINS } from '../../../mocks/seed/people';
import { renderHook, signInAs, setupMockBackend, waitFor } from '../../../mocks/__testutils__/mockApi';
import { profileErrorKey, useAddPickup, useRemovePickup, useRequestMedicalUpdate, useStudentProfile } from '../api';

setupMockBackend();

async function profile(studentId: string) {
  const h = await renderHook(() => useStudentProfile(studentId, 'en'));
  await waitFor(() => expect(h.current().isSuccess || h.current().isError).toBe(true));
  return h.current();
}

it('student: the parent-only sections are null', async () => {
  await signInAs(DEMO_LOGINS.student);
  const { data } = await profile('stu-1041');
  expect(data).toMatchObject({
    fullName: 'Omar Haddad',
    studentNo: 'ARZ-S-1041',
    class: 'EB9 B · Brevet class',
    homeroom: 'Ms. Khoury',
    termAverage: 15.6,
    attendanceRate: 97,
    officialExam: 'Brevet · June 2027',
    address: 'Achrafieh, Beirut',
    health: null,
    emergencyContacts: null,
    authorizedPickups: null,
    medicalUpdateRequest: null,
  });
  expect(data!.contacts![0]).toEqual({ fullName: expect.any(String), relationship: 'Father', phone: '+9613445908' });
});

it('parent: health, emergency contacts and pickups', async () => {
  await signInAs(DEMO_LOGINS.parent);
  const { data } = await profile('stu-1041');
  expect(data!.health).toMatchObject({ bloodType: 'O+' });
  expect(data!.authorizedPickups!.map(p => p.fullName)).toEqual(['Rania Haddad', 'Georges Haddad']);
  expect(data!.emergencyContacts!.map(c => c.relationship)).toEqual(['Father', 'Mother']);
  expect(data!.medicalUpdateRequest).toBeNull();
});

it('403 NOT_LINKED for another student', async () => {
  await signInAs(DEMO_LOGINS.student);
  expect((await profile('stu-3188')).error).toMatchObject({ status: 403, code: 'NOT_LINKED' });
});

const JOANNA: AddPickupRequest = { fullName: 'Joanna Haddad', relationship: 'Aunt', phone: '+961 70 987 654' };
const add = (body: Partial<AddPickupRequest> = {}, studentId = 'stu-1041') =>
  api.call(endpoints.profiles.addPickup, { path: { studentId }, body: { ...JOANNA, ...body } });
const review = (studentId = 'stu-1041') =>
  api.call(endpoints.profiles.requestMedicalUpdate, { path: { studentId }, body: { requestType: 'profileReview' } });

describe('#104 medical update request', () => {
  it('201, then the profile shows it open and a second one is 409', async () => {
    await signInAs(DEMO_LOGINS.parent);
    expect(await review()).toEqual({ requestId: expect.stringMatching(/^med-/), status: 'submitted' });
    const { data } = await profile('stu-1041');
    expect(data!.medicalUpdateRequest).toEqual({ requestId: expect.stringMatching(/^med-/), status: 'submitted' });
    await expect(review()).rejects.toMatchObject({ status: 409, code: 'MEDICAL_REVIEW_OPEN' });
    // Per child: Maya can still ask.
    await expect(review('stu-3188')).resolves.toMatchObject({ status: 'submitted' });
  });

  it('parents only', async () => {
    await signInAs(DEMO_LOGINS.student);
    await expect(review()).rejects.toMatchObject({ status: 403 });
  });

  it('the hook refetches the profile after a 409', async () => {
    await signInAs(DEMO_LOGINS.parent);
    await review();
    const errors: unknown[] = [];
    const h = await renderHook(() => useRequestMedicalUpdate('stu-1041', { onError: e => errors.push(e) }));
    const spy = jest.spyOn(h.client, 'invalidateQueries');
    await act(async () => {
      await h.current().mutateAsync().catch(() => undefined);
    });
    expect(errors[0]).toMatchObject({ code: 'MEDICAL_REVIEW_OPEN' });
    expect(spy).toHaveBeenCalledWith({ queryKey: qk.profiles.all });
  });
});

describe('#105 add a pickup', () => {
  it('201 with the id; the phone is stored as E.164', async () => {
    await signInAs(DEMO_LOGINS.parent);
    const res = await add();
    expect(res).toEqual({ pickupId: expect.stringMatching(/^pk-/), fullName: 'Joanna Haddad' });
    const { data } = await profile('stu-1041');
    expect(data!.authorizedPickups!.at(-1)).toEqual({ ...JOANNA, pickupId: res.pickupId, phone: '+96170987654' });
  });

  it('400 with field errors', async () => {
    await signInAs(DEMO_LOGINS.parent);
    await expect(add({ fullName: ' ', relationship: '', phone: '70 98' })).rejects.toMatchObject({
      status: 400,
      errors: { fullName: expect.any(Array), relationship: expect.any(Array), phone: expect.any(Array) },
    });
  });

  it('409 PICKUP_DUPLICATE for the same phone or name', async () => {
    await signInAs(DEMO_LOGINS.parent);
    await expect(add({ fullName: 'Someone Else', phone: '+961 71 330 912' })).rejects.toMatchObject({
      status: 409,
      code: 'PICKUP_DUPLICATE',
    });
    await expect(add({ fullName: 'georges haddad', phone: '+96170000000' })).rejects.toMatchObject({ status: 409 });
  });

  it('the hook refetches the profile on success', async () => {
    await signInAs(DEMO_LOGINS.parent);
    const h = await renderHook(() => useAddPickup('stu-1041'));
    const spy = jest.spyOn(h.client, 'invalidateQueries');
    await act(async () => {
      await h.current().mutateAsync(JOANNA);
    });
    expect(spy).toHaveBeenCalledWith({ queryKey: qk.profiles.all });
  });
});

describe('#106 remove a pickup', () => {
  const remove = (pickupId: string) =>
    api.call(endpoints.profiles.removePickup, { path: { studentId: 'stu-1041', pickupId } });

  it('204, then 404 for the same id', async () => {
    await signInAs(DEMO_LOGINS.parent);
    await expect(remove('pk-2')).resolves.toBeUndefined();
    expect((await profile('stu-1041')).data!.authorizedPickups!.map(p => p.pickupId)).toEqual(['pk-1']);
    await expect(remove('pk-2')).rejects.toMatchObject({ status: 404 });
  });

  it("another child's pickup id is 404", async () => {
    await signInAs(DEMO_LOGINS.parent);
    await expect(remove('pk-3')).rejects.toMatchObject({ status: 404 });
  });

  it('the hook refetches on 404', async () => {
    await signInAs(DEMO_LOGINS.parent);
    const h = await renderHook(() => useRemovePickup('stu-1041'));
    const spy = jest.spyOn(h.client, 'invalidateQueries');
    await act(async () => {
      await h.current().mutateAsync('pk-404').catch(() => undefined);
    });
    expect(spy).toHaveBeenCalledWith({ queryKey: qk.profiles.all });
  });
});

it('a bare 409 reads as the conflict the action can meet', () => {
  const bare = new AppError({ kind: 'http', status: 409 });
  expect(profileErrorKey(bare, 'medicalReview')).toBe('errors.MEDICAL_REVIEW_OPEN');
  expect(profileErrorKey(bare, 'addPickup')).toBe('errors.PICKUP_DUPLICATE');
  expect(profileErrorKey(new AppError({ kind: 'http', status: 409, code: 'PICKUP_DUPLICATE' }), 'medicalReview')).toBe(
    'errors.PICKUP_DUPLICATE',
  );
  // The live backend sends the generic CONFLICT code (checked in C49).
  const conflict = new AppError({ kind: 'http', status: 409, code: 'CONFLICT' });
  expect(profileErrorKey(conflict, 'medicalReview')).toBe('errors.MEDICAL_REVIEW_OPEN');
  expect(profileErrorKey(conflict, 'addPickup')).toBe('errors.PICKUP_DUPLICATE');
  expect(profileErrorKey(new AppError({ kind: 'offline' }), 'addPickup')).toBe('errors.NETWORK');
});
