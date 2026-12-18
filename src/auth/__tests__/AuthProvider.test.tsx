// C08 AuthProvider against the real mock backend: sign-in, wrong role (ADR-001), boot from the Keychain
// (also after an app restart and offline), expiry, and logout keeping only language and appearance.
import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import * as Keychain from 'react-native-keychain';
import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import { api, configureApi } from '../../api/client';
import { endpoints } from '../../api/endpoints';
import { errorMessageKey } from '../../api/errors';
import { resetSessionForTests } from '../../api/session';
import { mockTransport } from '../../api/transport/mock';
import { RoleProvider } from '../../hooks/useRole';
import { expireAccessTokens } from '../../mocks/auth';
import { db, resetDb } from '../../mocks/db';
import { setMockScenario } from '../../mocks/scenarios';
import { DEMO_LOGINS } from '../../mocks/seed/people';
import { newTestQueryClient, setupMockBackend, waitFor } from '../../mocks/__testutils__/mockApi';
import { enableBiometrics } from '../../services/biometrics';
import { prefs, userStorage } from '../../store/mmkv';
import { sessionServiceFor } from '../../store/secureSession';
import { AuthProvider, registerLogoutCleanup, useAuth, type AuthContextValue } from '../AuthProvider';

setupMockBackend();

const keychain = Keychain as unknown as typeof Keychain & { __reset: () => void };
const SERVICE = sessionServiceFor('student');

interface Mounted {
  auth: () => AuthContextValue;
  client: QueryClient;
  unmount: () => Promise<void>;
}

const mounted: Mounted[] = [];

async function mountAuth(opts: { strict?: boolean } = {}): Promise<Mounted> {
  const client = newTestQueryClient();
  let ctx: AuthContextValue | undefined;
  function Probe() {
    ctx = useAuth();
    return null;
  }
  const tree = (
    <RoleProvider role="student">
      <QueryClientProvider client={client}>
        <AuthProvider queryClient={client} bootDeadlineMs={500} logoutDeadlineMs={500}>
          <Probe />
        </AuthProvider>
      </QueryClientProvider>
    </RoleProvider>
  );
  let renderer: ReactTestRenderer.ReactTestRenderer | undefined;
  await act(async () => {
    renderer = ReactTestRenderer.create(opts.strict ? <React.StrictMode>{tree}</React.StrictMode> : tree);
  });
  const m: Mounted = {
    auth: () => ctx as AuthContextValue,
    client,
    unmount: async () => {
      await act(async () => renderer?.unmount());
    },
  };
  mounted.push(m);
  return m;
}

/** Kill the app: the JS process (access token, mock db) is gone, the Keychain stays. */
function killApp() {
  resetSessionForTests();
  resetDb();
}

async function signedInStudent(): Promise<Mounted> {
  const m = await mountAuth();
  await waitFor(() => expect(m.auth().state.status).toBe('signedOut'));
  let result: Awaited<ReturnType<AuthContextValue['signIn']>> | undefined;
  await act(async () => {
    result = await m.auth().signIn(DEMO_LOGINS.student, 'secret123');
  });
  expect(result).toMatchObject({ ok: true });
  return m;
}

async function storedEntry(): Promise<unknown> {
  const raw = await Keychain.getGenericPassword({ service: SERVICE });
  return raw ? JSON.parse(raw.password) : null;
}

beforeEach(() => {
  keychain.__reset();
  userStorage.clearAll();
});

afterEach(async () => {
  for (const m of mounted.splice(0)) {
    await m.unmount();
  }
});

describe('sign-in', () => {
  it('a student signs in: signed in, and the Keychain holds the refresh token with the user', async () => {
    const m = await signedInStudent();
    expect(m.auth().state).toMatchObject({ status: 'signedIn', user: { id: 'u-1041', studentId: 'stu-1041' } });
    expect(m.auth().user?.fullName).toBe('Omar Haddad');
    expect(await storedEntry()).toEqual({
      v: 1,
      refreshToken: expect.stringMatching(/^mock-rt\./),
      user: expect.objectContaining({ id: 'u-1041', roles: ['student'] }),
    });
  });

  it('ADR-001: a parent account is refused, nothing is stored and nothing else is called', async () => {
    const calls: string[] = [];
    configureApi({
      transports: {
        http: mockTransport,
        mock: req => {
          calls.push(`${req.method} ${req.url}`);
          return mockTransport(req);
        },
      },
    });
    const m = await mountAuth();
    await waitFor(() => expect(m.auth().state.status).toBe('signedOut'));
    let result: unknown;
    await act(async () => {
      result = await m.auth().signIn(DEMO_LOGINS.parent, 'secret123');
    });
    await act(async () => {
      await new Promise<void>(r => setTimeout(r, 20));
    });
    expect(result).toEqual({ ok: false, reason: 'wrongRole' });
    expect(m.auth().state.status).toBe('signedOut');
    expect(await storedEntry()).toBeNull();
    expect(calls).toEqual(['POST /auth/login']);
  });

  it.each([
    [DEMO_LOGINS.locked, 'errors.ACCOUNT_LOCKED'],
    [DEMO_LOGINS.disabled, 'errors.ACCOUNT_FORBIDDEN'],
  ])('%s gets its own message', async (email, key) => {
    const m = await mountAuth();
    await waitFor(() => expect(m.auth().state.status).toBe('signedOut'));
    let result: Awaited<ReturnType<AuthContextValue['signIn']>> | undefined;
    await act(async () => {
      result = await m.auth().signIn(email, 'secret123');
    });
    expect(result?.ok).toBe(false);
    expect(result && !result.ok && result.reason === 'error' && errorMessageKey(result.error)).toBe(key);
  });

  it('a wrong password maps to INVALID_CREDENTIALS, not "session ended"', async () => {
    const m = await mountAuth();
    await waitFor(() => expect(m.auth().state.status).toBe('signedOut'));
    let result: Awaited<ReturnType<AuthContextValue['signIn']>> | undefined;
    await act(async () => {
      result = await m.auth().signIn(DEMO_LOGINS.student, '123');
    });
    expect(result && !result.ok && result.reason === 'error' && errorMessageKey(result.error)).toBe(
      'errors.INVALID_CREDENTIALS',
    );
  });
});

describe('boot', () => {
  it('with no stored session: signed out', async () => {
    const m = await mountAuth();
    await waitFor(() => expect(m.auth().state).toEqual({ status: 'signedOut' }));
  });

  it('kill and reopen keeps the session (mock families are recreated after the restart)', async () => {
    const first = await signedInStudent();
    await first.unmount();
    killApp();

    // StrictMode runs the boot effect twice: still exactly one refresh (generation 2 below).
    const m = await mountAuth({ strict: true });
    await waitFor(() => expect(m.auth().state).toMatchObject({ status: 'signedIn', user: { id: 'u-1041' } }));
    // The refresh rotated and the new token was saved.
    expect(db.sessions[0].gen).toBe(2);
    expect(await storedEntry()).toMatchObject({ refreshToken: expect.stringMatching(/\.2$/) });
    // Authenticated calls work with the new access token.
    await expect(api.call(endpoints.config.profile)).resolves.toMatchObject({ userId: 'u-1041' });
  });

  it('offline at start: enters with the stored user', async () => {
    const first = await signedInStudent();
    await first.unmount();
    killApp();
    setMockScenario('offline');

    const m = await mountAuth();
    await waitFor(() => expect(m.auth().state).toMatchObject({ status: 'signedIn', user: { id: 'u-1041' } }));
    expect(await storedEntry()).not.toBeNull();
  });

  it('a revoked refresh token: signed out with "session ended", Keychain wiped', async () => {
    const first = await signedInStudent();
    await first.unmount();
    resetSessionForTests();
    db.sessions.forEach(f => (f.revoked = true));

    const m = await mountAuth();
    await waitFor(() => expect(m.auth().state).toEqual({ status: 'signedOut', reason: 'expired' }));
    expect(await storedEntry()).toBeNull();
  });

  it('a stored session of another role is wiped (ADR-001)', async () => {
    await Keychain.setGenericPassword(
      'skl',
      JSON.stringify({ v: 1, refreshToken: 'mock-rt.u-201.fam-0001.1', user: { id: 'u-201', fullName: 'Fadi', roles: ['parent'], children: [] } }),
      { service: SERVICE },
    );
    const m = await mountAuth();
    await waitFor(() => expect(m.auth().state).toEqual({ status: 'signedOut' }));
    expect(await storedEntry()).toBeNull();
  });
});

describe('expiry', () => {
  it('a refused refresh during use signs out once and wipes the user data', async () => {
    const m = await signedInStudent();
    m.client.setQueryData(['probe'], 1);
    db.sessions.forEach(f => (f.revoked = true));
    expireAccessTokens();
    await act(async () => {
      await Promise.allSettled([api.call(endpoints.config.profile), api.call(endpoints.config.preferences)]);
    });
    await waitFor(() => expect(m.auth().state).toEqual({ status: 'signedOut', reason: 'expired' }));
    expect(await storedEntry()).toBeNull();
    await waitFor(() => expect(m.client.getQueryCache().getAll()).toHaveLength(0));
  });
});

describe('logout', () => {
  it('revokes on the server, then clears everything except language and appearance', async () => {
    prefs.set('language', 'fr');
    prefs.set('appearance', 'dark');
    const cleanup = jest.fn();
    const unregister = registerLogoutCleanup(cleanup);
    const m = await signedInStudent();
    m.client.setQueryData(['probe'], 1);
    userStorage.set('etag:/cms/config?role=student&locale=en', '{}');

    await act(async () => {
      await m.auth().signOut();
    });

    expect(m.auth().state).toEqual({ status: 'signedOut', reason: 'loggedOut' });
    expect(db.sessions[0].revoked).toBe(true); // POST /auth/logout went out with the token
    expect(await storedEntry()).toBeNull();
    await waitFor(() => expect(m.client.getQueryCache().getAll()).toHaveLength(0));
    expect(userStorage.getAllKeys()).toEqual([]);
    expect(cleanup).toHaveBeenCalledTimes(1);
    expect(prefs.get('language')).toBe('fr');
    expect(prefs.get('appearance')).toBe('dark');
    unregister();
    prefs.remove('language');
    prefs.remove('appearance');
  });

  it('still signs out when the server is unreachable', async () => {
    const m = await signedInStudent();
    setMockScenario('offline');
    await act(async () => {
      await m.auth().signOut();
    });
    expect(m.auth().state).toEqual({ status: 'signedOut', reason: 'loggedOut' });
    expect(await storedEntry()).toBeNull();
  });
});

/** Records every request from here on. */
function recordCalls(): string[] {
  const calls: string[] = [];
  configureApi({
    transports: {
      http: mockTransport,
      mock: req => {
        calls.push(`${req.method} ${req.url}`);
        return mockTransport(req);
      },
    },
  });
  return calls;
}

describe('biometric unlock (C21, ADR-029)', () => {
  const prompt = { title: 'Unlock', cancel: 'Cancel' };
  const read = Keychain.getGenericPassword as jest.Mock;

  /** Signed in with the switch on, then the app is killed and started again. */
  async function lockedBoot(opts: { strict?: boolean } = {}) {
    const first = await signedInStudent();
    await enableBiometrics('student', prompt);
    await first.unmount();
    resetSessionForTests(); // the process is gone; the server (mock db) keeps its sessions
    const calls = recordCalls();
    const m = await mountAuth(opts);
    await waitFor(() => expect(m.auth().state.status).toBe('locked'));
    return { m, calls };
  }

  afterEach(() => prefs.remove('biometrics'));

  it.each([false, true])('nothing is requested before the scan; a good scan resumes the boot (StrictMode %s)', async strict => {
    const { m, calls } = await lockedBoot({ strict });
    expect(m.auth().user).toBeNull();
    expect(calls).toEqual([]);
    await act(async () => {
      expect(await m.auth().unlock(prompt)).toBe('ok');
    });
    await waitFor(() => expect(m.auth().state.status).toBe('signedIn'));
    expect(calls).toEqual(['POST /auth/refresh']);
  });

  it('a canceled scan stays locked', async () => {
    const { m, calls } = await lockedBoot();
    read.mockRejectedValueOnce(new Error('canceled'));
    await act(async () => {
      expect(await m.auth().unlock(prompt)).toBe('failed');
    });
    expect(m.auth().state.status).toBe('locked');
    expect(calls).toEqual([]);
  });

  it('log out from the lock screen: session gone and the switch off', async () => {
    const { m } = await lockedBoot();
    await act(async () => {
      await m.auth().signOut();
    });
    expect(m.auth().state).toEqual({ status: 'signedOut', reason: 'loggedOut' });
    expect(await storedEntry()).toBeNull();
    expect(prefs.get('biometrics')).toBeUndefined();
  });
});

describe('password changed (C21, #36)', () => {
  it('signs out with its reason, no logout call, and turns biometrics off', async () => {
    const m = await signedInStudent();
    await enableBiometrics('student', { title: 'x', cancel: 'y' });
    const calls = recordCalls();
    await act(async () => {
      await m.auth().passwordChanged();
    });
    expect(m.auth().state).toEqual({ status: 'signedOut', reason: 'passwordChanged' });
    expect(await storedEntry()).toBeNull();
    expect(calls).toEqual([]);
    expect(prefs.get('biometrics')).toBeUndefined();
  });
});
