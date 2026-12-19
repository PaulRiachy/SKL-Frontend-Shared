// C07: auth handlers (spec #1–#7) through the real pipeline: api.call → withAuth → mock transport.
import { api } from '../../api/client';
import { endpoints } from '../../api/endpoints';
import { getAccessToken } from '../../api/session';
import { expireAccessTokens } from '../auth';
import { db, resetDb } from '../db';
import { DEMO_LOGINS } from '../seed/people';
import { signInAs, setupMockBackend } from '../__testutils__/mockApi';

setupMockBackend();

const device = { pushToken: null, platform: 'android' as const, locale: 'en' as const };
const login = (email: string, password = 'secret123') =>
  api.call(endpoints.auth.login, { body: { email, password, device } });

describe('POST /auth/login', () => {
  it('signs in each demo role with the spec shape', async () => {
    const s = await login(DEMO_LOGINS.student);
    expect(s).toMatchObject({ expiresIn: 900, user: { id: 'u-1041', roles: ['student'], studentId: 'stu-1041', children: [] } });
    expect(s.accessToken).toEqual(expect.any(String));
    expect(s.refreshToken).toEqual(expect.any(String));
    expect(s.user).toHaveProperty('homeroomClassId', null);

    const p = await login(DEMO_LOGINS.parent);
    expect(p.user.roles).toEqual(['parent']);
    expect(p.user.children).toEqual([
      { studentId: 'stu-1041', fullName: 'Omar Haddad', className: 'EB9 B' },
      { studentId: 'stu-3188', fullName: 'Maya Haddad', className: 'EB6 A' },
    ]);
    expect(p.user).toHaveProperty('studentId', null);

    const t = await login(DEMO_LOGINS.teacher);
    expect(t.user).toMatchObject({ roles: ['teacher'], homeroomClassId: 'cls-eb9b' });
  });

  it('registers the device sent with the login', async () => {
    await login(DEMO_LOGINS.student);
    expect(db.devices).toEqual([{ userId: 'u-1041', familyId: expect.any(String), ...device }]);
  });

  it.each([
    ['a short password', DEMO_LOGINS.student, '12345', 401, 'INVALID_CREDENTIALS'],
    ['an unknown email', 'nobody@alarz.edu.lb', 'secret123', 401, 'INVALID_CREDENTIALS'],
    ['a locked account', DEMO_LOGINS.locked, 'secret123', 423, 'ACCOUNT_LOCKED'],
    ['a disabled account', DEMO_LOGINS.disabled, 'secret123', 403, 'ACCOUNT_FORBIDDEN'],
    ['a missing password', DEMO_LOGINS.student, '', 400, 'INVALID_FIELDS'],
  ])('refuses %s', async (_label, email, password, status, code) => {
    await expect(login(email, password)).rejects.toMatchObject({ kind: 'http', status, code });
  });

  it('refuses an account with no role (403)', async () => {
    db.users.find(u => u.id === 'u-1041')!.roles = [];
    await expect(login(DEMO_LOGINS.student)).rejects.toMatchObject({ status: 403, code: 'ACCOUNT_FORBIDDEN' });
  });
});

describe('POST /auth/refresh', () => {
  it('rotates, and reusing an old token revokes the whole family', async () => {
    const first = await login(DEMO_LOGINS.student);
    const second = await api.call(endpoints.auth.refresh, { body: { refreshToken: first.refreshToken } });
    expect(second.refreshToken).not.toBe(first.refreshToken);

    await expect(api.call(endpoints.auth.refresh, { body: { refreshToken: first.refreshToken } })).rejects.toMatchObject({
      status: 401,
      code: 'REFRESH_TOKEN_REUSED',
    });
    // The family is gone: even the newest token is refused.
    await expect(api.call(endpoints.auth.refresh, { body: { refreshToken: second.refreshToken } })).rejects.toMatchObject({
      status: 401,
    });
  });

  it('an expired access token goes through the single-flight refresh and the call succeeds', async () => {
    const session = await signInAs(DEMO_LOGINS.student);
    const before = session.stored();
    expireAccessTokens();
    const [a, b] = await Promise.all([
      api.call(endpoints.config.profile),
      api.call(endpoints.config.preferences),
    ]);
    expect(a.userId).toBe('u-1041');
    expect(b.notify).toBeDefined();
    expect(session.stored()).not.toBe(before);
    expect(getAccessToken()).not.toBe(session.accessToken);
    // One rotation for both calls: the family is at generation 2.
    expect(db.sessions[0].gen).toBe(2);
  });

  // C08: the mock db is in memory, so killing the app forgets every family (ADR-012).
  it('after an app restart, recreates the family a stored token names and rotates it', async () => {
    const first = await login(DEMO_LOGINS.student);
    resetDb();
    const next = await api.call(endpoints.auth.refresh, { body: { refreshToken: first.refreshToken } });
    expect(next.refreshToken).not.toBe(first.refreshToken);
    expect(db.sessions).toEqual([expect.objectContaining({ userId: 'u-1041', gen: 2, revoked: false })]);
    // Reuse detection still applies to the recreated family.
    await expect(api.call(endpoints.auth.refresh, { body: { refreshToken: first.refreshToken } })).rejects.toMatchObject({
      code: 'REFRESH_TOKEN_REUSED',
    });
  });

  it('a new sign-in after a restart never reuses a recreated family id', async () => {
    const first = await login(DEMO_LOGINS.student);
    resetDb();
    await api.call(endpoints.auth.refresh, { body: { refreshToken: first.refreshToken } });
    await login(DEMO_LOGINS.teacher);
    const ids = db.sessions.map(f => f.familyId);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it.each([
    ['a malformed token', 'mock-rt.fam-0001.1'],
    ['an unknown user', 'mock-rt.u-nobody.fam-0009.1'],
    ['a locked user', 'mock-rt.u-locked.fam-0009.1'],
  ])('refuses %s', async (_label, refreshToken) => {
    const locked = db.users.find(u => u.status === 'locked');
    const token = refreshToken.replace('u-locked', locked?.id ?? 'u-locked');
    await expect(api.call(endpoints.auth.refresh, { body: { refreshToken: token } })).rejects.toMatchObject({
      status: 401,
      code: 'INVALID_REFRESH_TOKEN',
    });
  });

  it('refuses a token whose user does not own the family', async () => {
    const first = await login(DEMO_LOGINS.student);
    const forged = first.refreshToken.replace('mock-rt.u-1041.', 'mock-rt.u-201.');
    await expect(api.call(endpoints.auth.refresh, { body: { refreshToken: forged } })).rejects.toMatchObject({
      code: 'INVALID_REFRESH_TOKEN',
    });
  });
});

describe('logout, passwords and devices', () => {
  it('logout answers 204 and revokes the refresh token', async () => {
    const s = await signInAs(DEMO_LOGINS.parent);
    // A second phone of the same parent keeps its push token.
    await login(DEMO_LOGINS.parent).then(() => undefined);
    db.devices.forEach(d => (d.pushToken = d.familyId === db.sessions[1].familyId ? 'other-phone' : d.pushToken));
    await expect(api.call(endpoints.auth.logout, { body: { refreshToken: s.refreshToken } })).resolves.toBeUndefined();
    expect(db.devices.map(d => d.pushToken)).toEqual(['other-phone']);
    await expect(api.call(endpoints.auth.refresh, { body: { refreshToken: s.refreshToken } })).rejects.toMatchObject({ status: 401 });
  });

  it('forgot-password always answers 202', async () => {
    await expect(api.call(endpoints.auth.forgotPassword, { body: { email: 'who@x.com', locale: 'en' } })).resolves.toMatchObject({
      expiresInMinutes: 30,
    });
  });

  it('reset-password: 400 bad token, 422 policy, 204 then only the new password works', async () => {
    const email = DEMO_LOGINS.student;
    const reset = (token: string, newPassword: string) =>
      api.call(endpoints.auth.resetPassword, { body: { email, token, newPassword } });
    await expect(reset('bad', 'NewPass123')).rejects.toMatchObject({ status: 400 });
    await expect(reset('tok', 'short')).rejects.toMatchObject({ status: 422 });
    await expect(reset('tok', 'NewPass123')).resolves.toBeUndefined();
    await expect(login(email, 'secret123')).rejects.toMatchObject({ status: 401 });
    await expect(login(email, 'NewPass123')).resolves.toBeDefined();
  });

  it('change-password: 400 wrong current, 422 policy, 204 revokes every session', async () => {
    const s = await signInAs(DEMO_LOGINS.teacher);
    const change = (currentPassword: string, newPassword: string) =>
      api.call(endpoints.auth.changePassword, { body: { currentPassword, newPassword } });
    await expect(change('nope', 'NewPass123')).rejects.toMatchObject({ status: 400, code: 'INVALID_CURRENT_PASSWORD' });
    await expect(change('secret123', 'short')).rejects.toMatchObject({ status: 422 });
    await expect(change('secret123', 'NewPass123')).resolves.toBeUndefined();
    await expect(api.call(endpoints.auth.refresh, { body: { refreshToken: s.refreshToken } })).rejects.toMatchObject({ status: 401 });
  });

  it('PUT /me/devices stores the device', async () => {
    await signInAs(DEMO_LOGINS.parent);
    await api.call(endpoints.auth.registerDevice, { body: { pushToken: 'fcm-2', platform: 'android', locale: 'ar' } });
    expect(db.devices).toEqual([{ userId: 'u-201', familyId: expect.any(String), pushToken: 'fcm-2', platform: 'android', locale: 'ar' }]);
  });

  it('a push token belongs to one account: 403 DEVICE_FORBIDDEN for another', async () => {
    db.devices.push({ userId: 'u-1041', familyId: 'f', pushToken: 'fcm-2', platform: 'android', locale: 'en' });
    await signInAs(DEMO_LOGINS.parent);
    const body = { pushToken: 'fcm-2', platform: 'android', locale: 'en' } as const;
    await expect(api.call(endpoints.auth.registerDevice, { body })).rejects.toMatchObject({ status: 403, code: 'DEVICE_FORBIDDEN' });
  });

  it('calls without a session answer 401 (session expired)', async () => {
    await expect(api.call(endpoints.config.profile)).rejects.toMatchObject({ status: 401 });
  });
});
