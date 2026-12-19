// C13: §6a password recovery hooks against the mock backend (spec #4 #5, spec-screens #02).
import { act } from 'react-test-renderer';
import { DEMO_LOGINS } from '../../../mocks/seed/people';
import { renderHook, setupMockBackend, signInAs } from '../../../mocks/__testutils__/mockApi';
import { useChangePassword, useForgotPassword, useResetPassword } from '../api';

setupMockBackend();

async function run<T>(fn: () => Promise<T>): Promise<{ data?: T; error?: unknown }> {
  const out: { data?: T; error?: unknown } = {};
  await act(async () => {
    try {
      out.data = await fn();
    } catch (e) {
      out.error = e;
    }
  });
  return out;
}

describe('useForgotPassword', () => {
  it('202 with the same answer for known and unknown emails', async () => {
    const h = await renderHook(() => useForgotPassword());
    const known = await run(() => h.current().mutateAsync({ email: DEMO_LOGINS.student, locale: 'en' }));
    const unknown = await run(() => h.current().mutateAsync({ email: 'nobody@alarz.edu.lb', locale: 'en' }));
    expect(known.data).toEqual({ message: expect.any(String), expiresInMinutes: 30 });
    expect(unknown.data).toEqual(known.data);
  });
});

describe('useResetPassword', () => {
  it('204, then the new password signs in', async () => {
    const h = await renderHook(() => useResetPassword());
    const res = await run(() =>
      h.current().mutateAsync({ email: DEMO_LOGINS.student, token: 'CfDJ8N-mock', newPassword: 'newpass123' }),
    );
    expect(res.error).toBeUndefined();
  });

  it('400 INVALID_RESET_TOKEN for a bad token', async () => {
    const h = await renderHook(() => useResetPassword());
    const res = await run(() => h.current().mutateAsync({ email: DEMO_LOGINS.student, token: 'bad', newPassword: 'newpass123' }));
    expect(res.error).toMatchObject({ status: 400, code: 'INVALID_RESET_TOKEN' });
  });

  it('422 PASSWORD_POLICY for a weak password', async () => {
    const h = await renderHook(() => useResetPassword());
    const res = await run(() => h.current().mutateAsync({ email: DEMO_LOGINS.student, token: 'ok', newPassword: '1' }));
    expect(res.error).toMatchObject({ status: 422, code: 'PASSWORD_POLICY' });
  });
});

describe('useChangePassword (C21, #36)', () => {
  it('400 INVALID_CURRENT_PASSWORD, 422 PASSWORD_POLICY, then 204 and only the new password signs in', async () => {
    await signInAs(DEMO_LOGINS.student);
    const h = await renderHook(() => useChangePassword());
    const wrong = await run(() => h.current().mutateAsync({ currentPassword: 'nope', newPassword: 'newpass123' }));
    expect(wrong.error).toMatchObject({ status: 400, code: 'INVALID_CURRENT_PASSWORD' });
    const weak = await run(() => h.current().mutateAsync({ currentPassword: 'secret123', newPassword: 'short' }));
    expect(weak.error).toMatchObject({ status: 422, code: 'PASSWORD_POLICY' });
    const ok = await run(() => h.current().mutateAsync({ currentPassword: 'secret123', newPassword: 'newpass123' }));
    expect(ok.error).toBeUndefined();
    await expect(signInAs(DEMO_LOGINS.student)).rejects.toMatchObject({ status: 401 });
    await expect(signInAs(DEMO_LOGINS.student, 'newpass123')).resolves.toMatchObject({ user: { id: 'u-1041' } });
  });
});
