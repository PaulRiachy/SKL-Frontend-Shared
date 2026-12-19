// §6a Auth handlers (spec-auth.md #1–#7). Demo logins: seed/people.ts DEMO_LOGINS; any password of
// 6+ characters works until the user changes it (then only the new one).
import { endpoints } from '../../api/endpoints';
import { problem, registerMockHandler } from '../../api/transport/mockRegistry';
import type { DeviceInfo, LinkedChild, SessionUser } from '../../api/types/auth';
import { db, find } from '../db';
import { familyOfRefreshToken, revokeAllSessions, revokeFamily, rotate, startSession, withCaller } from '../auth';
import type { SeedUser } from '../seed/types';

const MIN_MOCK_PASSWORD = 6;
/** Password policy for new passwords (spec #5/#6 answer 422). */
const MIN_NEW_PASSWORD = 8;

function passwordMatches(user: SeedUser, password: string): boolean {
  return user.password !== undefined ? user.password === password : password.length >= MIN_MOCK_PASSWORD;
}

function sessionUser(user: SeedUser): SessionUser {
  const children: LinkedChild[] = find.childrenOf(user.id).flatMap(link => {
    const s = find.student(link.studentId);
    return s ? [{ studentId: s.id, fullName: s.fullName, className: find.class(s.classId)?.name ?? '' }] : [];
  });
  return {
    id: user.id,
    fullName: user.fullName,
    roles: user.roles,
    studentId: user.studentId ?? null,
    homeroomClassId: user.homeroomClassId ?? null,
    children,
  };
}

/** One row per sign-in: re-registering replaces it (new token or locale). A push token belongs to one account. */
function saveDevice(userId: string, familyId: string, device: DeviceInfo): void {
  db.devices = db.devices.filter(d => d.familyId !== familyId && !(device.pushToken && d.pushToken === device.pushToken));
  db.devices.push({ userId, familyId, ...device });
}

function tokenOfAnotherAccount(userId: string, device: DeviceInfo): boolean {
  return !!device.pushToken && db.devices.some(d => d.pushToken === device.pushToken && d.userId !== userId);
}

const deviceForbidden = () => problem(403, 'DEVICE_FORBIDDEN', 'Device registration denied');

function familyOf(refreshToken: string): string {
  return familyOfRefreshToken(refreshToken)?.familyId ?? '';
}

function policyError() {
  return problem(422, 'PASSWORD_POLICY', 'Password too weak', {
    newPassword: [`At least ${MIN_NEW_PASSWORD} characters.`],
  });
}

export function registerAuthHandlers(): void {
  registerMockHandler(endpoints.auth.login, ({ body }) => {
    if (!body?.email || !body.password) {
      return problem(400, 'INVALID_FIELDS', 'Email and password are required', {
        ...(body?.email ? {} : { email: ['Required.'] }),
        ...(body?.password ? {} : { password: ['Required.'] }),
      });
    }
    const user = find.userByEmail(body.email);
    if (!user || !passwordMatches(user, body.password)) {
      return problem(401, 'INVALID_CREDENTIALS', 'Wrong email or password');
    }
    if (user.status === 'locked') {
      return problem(423, 'ACCOUNT_LOCKED', 'Account locked');
    }
    if (user.status === 'disabled') {
      return problem(403, 'ACCOUNT_FORBIDDEN', 'Account disabled');
    }
    if (user.roles.length === 0) {
      return problem(403, 'ACCOUNT_FORBIDDEN', 'This account has no role');
    }
    if (body.device && tokenOfAnotherAccount(user.id, body.device)) {
      return deviceForbidden();
    }
    const pair = startSession(user.id);
    if (body.device) {
      saveDevice(user.id, familyOf(pair.refreshToken), body.device);
    }
    return { body: { ...pair, user: sessionUser(user) } };
  });

  registerMockHandler(endpoints.auth.refresh, ({ body }) => {
    const result = rotate(body?.refreshToken ?? '');
    if (!result.ok) {
      return problem(401, result.reason === 'reused' ? 'REFRESH_TOKEN_REUSED' : 'INVALID_REFRESH_TOKEN', 'Sign in again');
    }
    return { body: result.pair };
  });

  registerMockHandler(endpoints.auth.logout, req =>
    withCaller(req, (user, familyId) => {
      const family = familyOfRefreshToken(req.body?.refreshToken ?? '');
      if (family && family.userId === user.id) {
        revokeFamily(family.familyId);
      }
      // Only this device's push token (spec #3): the device registered by this sign-in.
      db.devices = db.devices.filter(d => d.familyId !== familyId);
      return { status: 204 };
    }),
  );

  registerMockHandler(endpoints.auth.forgotPassword, ({ body }) => {
    if (!body?.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email.trim())) {
      return problem(400, 'INVALID_FIELDS', 'A valid email is required', { email: ['Enter a valid email.'] });
    }
    // The same answer for unknown emails (no account enumeration).
    return {
      status: 202,
      body: { message: 'If this email is registered, a reset link is on its way.', expiresInMinutes: 30 },
    };
  });

  registerMockHandler(endpoints.auth.resetPassword, ({ body }) => {
    const user = body?.email ? find.userByEmail(body.email) : undefined;
    // Mock rule: any token works except "bad" (and an unknown email).
    if (!user || !body.token || body.token === 'bad') {
      return problem(400, 'INVALID_RESET_TOKEN', 'This link is invalid or has expired');
    }
    if ((body.newPassword ?? '').length < MIN_NEW_PASSWORD) {
      return policyError();
    }
    user.password = body.newPassword;
    revokeAllSessions(user.id);
    return { status: 204 };
  });

  registerMockHandler(endpoints.auth.changePassword, req =>
    withCaller(req, user => {
      const { currentPassword = '', newPassword = '' } = req.body ?? {};
      if (!passwordMatches(user, currentPassword)) {
        return problem(400, 'INVALID_CURRENT_PASSWORD', 'The current password is wrong', {
          currentPassword: ['Wrong password.'],
        });
      }
      if (newPassword.length < MIN_NEW_PASSWORD || newPassword === currentPassword) {
        return policyError();
      }
      user.password = newPassword;
      revokeAllSessions(user.id);
      return { status: 204 };
    }),
  );

  registerMockHandler(endpoints.auth.registerDevice, req =>
    withCaller(req, (user, familyId) => {
      const device = req.body;
      if (!device?.platform || !device.locale) {
        return problem(400, 'INVALID_FIELDS', 'platform and locale are required');
      }
      if (tokenOfAnotherAccount(user.id, device)) {
        return deviceForbidden();
      }
      saveDevice(user.id, familyId, device);
      return { status: 204 };
    }),
  );
}
