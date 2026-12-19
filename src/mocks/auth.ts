// Mock tokens and the caller check (API-LAYER §4, ARCHITECTURE §6, ADR-011).
// Access token:  mock-at.<n>          → db.accessTokens row {userId, familyId, expired}
// Refresh token: mock-rt.<userId>.<familyId>.<gen>; only the current generation is valid, and
// presenting an older one is reuse: the whole family is revoked (spec #2).
// App restarts (C08): the mock db lives in memory, so after the app is killed the stored refresh token
// names a family the new process never saw. `rotate` then recreates that family for the user named in
// the token (an active seed user only), so "kill and reopen keeps the session" works in mock mode.
// Families the process does know keep the reuse and revocation rules (ADR-012).
import type { MockRequest, MockResult } from '../api/transport/mockRegistry';
import { problem } from '../api/transport/mockRegistry';
import type { TokenPair } from '../api/types/auth';
import { apiMode, envAppRole } from '../utils/env';
import { db, find, nextId } from './db';
import { DEMO_LOGINS } from './seed/people';
import type { SeedUser } from './seed/types';

/** Seconds, as the spec (900). */
export const ACCESS_TOKEN_TTL = 900;

const REFRESH_TOKEN = /^mock-rt\.([^.]+)\.([^.]+)\.(\d+)$/;

function refreshTokenOf(userId: string, familyId: string, gen: number): string {
  return `mock-rt.${userId}.${familyId}.${gen}`;
}

function parseRefreshToken(refreshToken: string | undefined): { userId: string; familyId: string; gen: number } | undefined {
  const m = REFRESH_TOKEN.exec(refreshToken ?? '');
  return m ? { userId: m[1], familyId: m[2], gen: Number(m[3]) } : undefined;
}

/** A family id no session uses yet (`seq` restarts with the process, recreated families keep theirs). */
function newFamilyId(): string {
  let id = nextId('fam');
  while (db.sessions.some(s => s.familyId === id)) {
    id = nextId('fam');
  }
  return id;
}

function issueAccess(userId: string, familyId: string): string {
  const token = `mock-at.${nextId('at')}`;
  db.accessTokens[token] = { userId, familyId, expired: false };
  return token;
}

/** A new family (sign-in). */
export function startSession(userId: string): TokenPair {
  const familyId = newFamilyId();
  db.sessions.push({ familyId, userId, gen: 1, revoked: false });
  return { accessToken: issueAccess(userId, familyId), expiresIn: ACCESS_TOKEN_TTL, refreshToken: refreshTokenOf(userId, familyId, 1) };
}

export type RotateResult = { ok: true; pair: TokenPair } | { ok: false; reason: 'invalid' | 'reused' | 'revoked' };

/**
 * After an app restart: recreate the family a well-formed token names, at the token's generation, if
 * this process has never seen it and the token's user is an active seed user.
 */
function rehydrateFamily(parsed: { userId: string; familyId: string; gen: number }) {
  const user = find.user(parsed.userId);
  if (!user || user.status !== 'active' || user.roles.length === 0) {
    return undefined;
  }
  const family = { familyId: parsed.familyId, userId: parsed.userId, gen: parsed.gen, revoked: false };
  db.sessions.push(family);
  return family;
}

export function rotate(refreshToken: string): RotateResult {
  const parsed = parseRefreshToken(refreshToken);
  if (!parsed) {
    return { ok: false, reason: 'invalid' };
  }
  const known = db.sessions.find(s => s.familyId === parsed.familyId);
  const family = known ?? rehydrateFamily(parsed);
  if (!family || family.userId !== parsed.userId) {
    return { ok: false, reason: 'invalid' };
  }
  if (family.revoked) {
    return { ok: false, reason: 'revoked' };
  }
  const gen = parsed.gen;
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
      refreshToken: refreshTokenOf(family.userId, family.familyId, family.gen),
    },
  };
}

export function familyOfRefreshToken(refreshToken: string) {
  const parsed = parseRefreshToken(refreshToken);
  return parsed ? db.sessions.find(s => s.familyId === parsed.familyId && s.userId === parsed.userId) : undefined;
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
  if (!row && token && !token.startsWith('mock-at.')) {
    // Hybrid builds (Phase 7, C47): the user signed in on the real backend, so the token is the backend's, not
    // ours. The modules that are still mocked answer as the app's demo user until their card goes live.
    const demo = apiMode() === 'hybrid' ? find.userByEmail(DEMO_LOGINS[envAppRole() ?? 'student']) : undefined;
    if (demo) {
      return { ok: true, user: demo, familyId: 'hybrid' };
    }
  }
  const family = row && db.sessions.find(s => s.familyId === row.familyId);
  const user = row && find.user(row.userId);
  if (!row || row.expired || !family || family.revoked || !user) {
    return { ok: false, error: problem(401, 'UNAUTHORIZED', 'Sign in again') };
  }
  return { ok: true, user, familyId: row.familyId };
}

/** The user behind a live mock access token, or null (the mock SignalR hub routes events with it, C20). */
export function userIdOfAccessToken(token: string | null): string | null {
  const row = token ? db.accessTokens[token] : undefined;
  return row && !row.expired ? row.userId : null;
}

/** Wraps a handler body that needs a signed-in user. */
export function withCaller<R>(
  req: Pick<MockRequest, 'headers'>,
  fn: (user: SeedUser, familyId: string) => MockResult<R>,
): MockResult<R> {
  const caller = callerOf(req);
  return caller.ok ? fn(caller.user, caller.familyId) : caller.error;
}
