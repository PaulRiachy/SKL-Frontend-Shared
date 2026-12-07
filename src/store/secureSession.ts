// The stored session (ARCHITECTURE §6, ADR-013): ONE Keychain/Keystore entry holding the refresh token
// and a snapshot of the signed-in user. The refresh response has no `user`, so the snapshot is how a
// cold start (also offline) knows the roles and the studentId. One entry = they never drift apart, and
// one delete wipes both.
//
// Races handled here:
// - Every Keychain operation runs through ONE serial queue: a refresh's late `save` can never land after
//   logout's `clear` and bring the token back (the clear bumps a generation; older saves are dropped).
// - `withAuth` asks for the refresh token on every request until an access token exists: the value is
//   cached in memory after the first read.
import * as Keychain from 'react-native-keychain';
import type { SessionHandlers } from '../api/session';
import type { SessionUser, TokenPair } from '../api/types/auth';
import type { Role } from '../theme/roleThemes';

export interface StoredSession {
  refreshToken: string;
  user: SessionUser;
}

interface StoredV1 extends StoredSession {
  v: 1;
}

export interface SecureSession {
  /** The stored session, or null (never signed in, signed out, or an unreadable entry, which is wiped). */
  read(): Promise<StoredSession | null>;
  /** Sign-in: remember the user; the next `save` (from setSession) writes it with the refresh token. */
  stageUser(user: SessionUser): void;
  /** Persist a new pair (sign-in or rotation) with the staged or stored user. */
  save(pair: TokenPair): Promise<void>;
  /** Logout or expiry. */
  clear(): Promise<void>;
  /** Adapter for `configureSession` (api/session.ts). */
  handlers(): Pick<SessionHandlers, 'getRefreshToken' | 'saveTokens' | 'clearTokens'>;
}

/** One Keychain service per app, so the three apps never share a session on one phone. */
export function sessionServiceFor(role: Role): string {
  return `skl.${role}.session`;
}

function isSessionUser(v: unknown): v is SessionUser {
  const u = v as Partial<SessionUser> | null;
  return !!u && typeof u.id === 'string' && typeof u.fullName === 'string' && Array.isArray(u.roles);
}

function parse(raw: string): StoredSession | null {
  try {
    const data = JSON.parse(raw) as Partial<StoredV1>;
    if (data.v === 1 && typeof data.refreshToken === 'string' && data.refreshToken && isSessionUser(data.user)) {
      return { refreshToken: data.refreshToken, user: data.user };
    }
  } catch {
    // Not ours or corrupt: treated as signed out.
  }
  return null;
}

export function createSecureSession(role: Role): SecureSession {
  const service = sessionServiceFor(role);
  /** undefined = not read yet; null = nothing stored. */
  let cache: StoredSession | null | undefined;
  let staged: SessionUser | null = null;
  /** Bumped by `clear`: a save queued before it must not write afterwards. */
  let generation = 0;
  let queue: Promise<unknown> = Promise.resolve();

  function serial<T>(op: () => Promise<T>): Promise<T> {
    const run = queue.then(op, op);
    queue = run.catch(() => undefined);
    return run;
  }

  async function wipe(): Promise<void> {
    await Keychain.resetGenericPassword({ service });
  }

  function read(): Promise<StoredSession | null> {
    if (cache !== undefined) {
      return Promise.resolve(cache);
    }
    return serial(async () => {
      if (cache !== undefined) {
        return cache;
      }
      let found: StoredSession | null = null;
      try {
        const entry = await Keychain.getGenericPassword({ service });
        if (entry) {
          found = parse(entry.password);
          if (!found) {
            await wipe();
          }
        }
      } catch {
        // Keystore unreadable (e.g. keys invalidated after a lock-screen change): start signed out.
        await wipe().catch(() => undefined);
      }
      cache = found;
      return found;
    });
  }

  function save(pair: TokenPair): Promise<void> {
    const gen = generation;
    const user = staged ?? cache?.user ?? null;
    staged = null;
    if (!user) {
      // A rotation with no known user (shouldn't happen): keep the token in memory only.
      return Promise.resolve();
    }
    const next: StoredSession = { refreshToken: pair.refreshToken, user };
    cache = next;
    return serial(async () => {
      if (gen !== generation) {
        return; // logged out meanwhile
      }
      const value: StoredV1 = { v: 1, ...next };
      await Keychain.setGenericPassword('skl', JSON.stringify(value), {
        service,
        accessible: Keychain.ACCESSIBLE.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
      });
    });
  }

  function clear(): Promise<void> {
    generation += 1;
    cache = null;
    staged = null;
    return serial(wipe);
  }

  return {
    read,
    stageUser: user => {
      staged = user;
    },
    save,
    clear,
    handlers: () => ({
      getRefreshToken: async () => (await read())?.refreshToken ?? null,
      saveTokens: save,
      clearTokens: clear,
    }),
  };
}
