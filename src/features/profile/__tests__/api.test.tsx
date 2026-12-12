// C21: §6r student profile hook against the mock backend (spec #103, spec-screens #33).
import { DEMO_LOGINS } from '../../../mocks/seed/people';
import { renderHook, signInAs, setupMockBackend, waitFor } from '../../../mocks/__testutils__/mockApi';
import { useStudentProfile } from '../api';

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
  expect(data!.contacts[0]).toEqual({ name: expect.any(String), relationship: 'Father', phone: '+9613445908' });
});

it('parent: health, emergency contacts and pickups', async () => {
  await signInAs(DEMO_LOGINS.parent);
  const { data } = await profile('stu-1041');
  expect(data!.health).toMatchObject({ bloodType: 'O+' });
  expect(data!.authorizedPickups).toHaveLength(1);
});

it('403 NOT_LINKED for another student', async () => {
  await signInAs(DEMO_LOGINS.student);
  expect((await profile('stu-3188')).error).toMatchObject({ status: 403, code: 'NOT_LINKED' });
});
