// Mock tokens and the caller check (API-LAYER §4, ARCHITECTURE §6, ADR-011).
// Access token:  mock-at.<n>          → db.accessTokens row {userId, familyId, expired}
// Refresh token: mock-rt.<familyId>.<gen>; only the current generation is valid, and presenting an
// older one is reuse: the whole family is revoked (spec #2).
import type { MockRequest, MockResult } from '../api/transport/mockRegistry';
import { problem } from '../api/transport/mockRegistry';
import type { TokenPair } from '../api/types/auth';
import { db, find, nextId } from './db';
import type { SeedUser } from './seed/types';

/** Seconds, as the spec (900). */
export const ACCESS_TOKEN_TTL = 900;

function refreshTokenOf(familyId: string, gen: number): string {
  return `mock-rt.${familyId}.${gen}`;
}

function issueAccess(userId: string, familyId: string): string {
  const token = `mock-at.${nextId('at')}`;
  db.accessTokens[token] = { userId, familyId, expired: false };
  return token;
}

/** A new family (sign-in). */
export function startSession(userId: string): TokenPair {
  const familyId = nextId('fam');
  db.sessions.push({ familyId, userId, gen: 1, revoked: false });
  return { accessToken: issueAccess(userId, familyId), expiresIn: ACCESS_TOKEN_TTL, refreshToken: refreshTokenOf(familyId, 1) };
}

export type RotateResult = { ok: true; pair: TokenPair } | { ok: false; reason: 'invalid' | 'reused' | 'revoked' };

export function rotate(refreshToken: string): RotateResult {
  const m = /^mock-rt\.(.+)\.(\d+)$/.exec(refreshToken ?? '');
  const family = m ? db.sessions.find(s => s.familyId === m[1]) : undefined;
  if (!m || !family) {
    return { ok: false, reason: 'invalid' };
  }
  if (family.revoked) {
    return { ok: false, reason: 'revoked' };
  }
  const gen = Number(m[2]);
  if (gen !== family.gen) {
    revokeFamily(family.familyId);
    return { ok: false, reason: 'reused' };
  }
  family.gen += 1;
  return {
    ok: true,
    pair: {
      accessToken: issueAccess(family.userId, family.familyId),
      expiresIn: ACCESS_TOKEN_TTL,
      refreshToken: refreshTokenOf(family.familyId, family.gen),
    },
  };
}

export function familyOfRefreshToken(refreshToken: string) {
  const m = /^mock-rt\.(.+)\.(\d+)$/.exec(refreshToken ?? '');
  return m ? db.sessions.find(s => s.familyId === m[1]) : undefined;
}

export function revokeFamily(familyId: string): void {
  const family = db.sessions.find(s => s.familyId === familyId);
  if (family) {
    family.revoked = true;
  }
}

/** Change password: the security stamp changes, every refresh family of the user is revoked. */
export function revokeAllSessions(userId: string): void {
  db.sessions.filter(s => s.userId === userId).forEach(s => (s.revoked = true));
}

/** Tests: every current access token answers 401, so the next call goes through the refresh. */
export function expireAccessTokens(): void {
  Object.values(db.accessTokens).forEach(t => (t.expired = true));
}

export type Caller = { ok: true; user: SeedUser; familyId: string } | { ok: false; error: MockResult<never> };

/** The signed-in user behind `Authorization: Bearer`, or a 401. Headers are lower-cased. */
export function callerOf(req: Pick<MockRequest, 'headers'>): Caller {
  const header = req.headers.authorization ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  const row = db.accessTokens[token];
  const family = row && db.sessions.find(s => s.familyId === row.familyId);
  const user = row && find.user(row.userId);
  if (!row || row.expired || !family || family.revoked || !user) {
    return { ok: false, error: problem(401, 'UNAUTHORIZED', 'Sign in again') };
  }
  return { ok: true, user, familyId: row.familyId };
}

/** Wraps a handler body that needs a signed-in user. */
export function withCaller<R>(
  req: Pick<MockRequest, 'headers'>,
  fn: (user: SeedUser, familyId: string) => MockResult<R>,
): MockResult<R> {
  const caller = callerOf(req);
  return caller.ok ? fn(caller.user, caller.familyId) : caller.error;
}
