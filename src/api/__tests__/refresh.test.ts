// Single-flight refresh (ARCHITECTURE §6, ADR-011): concurrent 401s share ONE /auth/refresh, because
// refresh tokens rotate and a reused token revokes the whole family.
import { api, configureApi, resetApiConfig } from '../client';
import { endpoints } from '../endpoints';
import { SESSION_EXPIRED } from '../errors';
import { configureSession, endSession, getAccessToken, resetSessionForTests, setSession } from '../session';
import type { TokenPair } from '../types/auth';
import type { TransportRequest, TransportResponse } from '../transport/types';
import { bearer, deferred, fakeTransport, flush, json } from '../__testutils__/fakeTransport';
import type { Deferred } from '../__testutils__/fakeTransport';

/** A tiny auth server: one valid access token at a time, rotating refresh tokens. */
function server(opts: { refreshGate?: Deferred<void>; refreshFails?: () => TransportResponse | Error } = {}) {
  const state = { valid: 'A1', refreshToken: 'r1', n: 1, refreshCalls: 0 };
  const t = fakeTransport(async (req: TransportRequest) => {
    if (req.endpoint.id === 'auth.refresh') {
      state.refreshCalls += 1;
      await opts.refreshGate?.promise;
      const fail = opts.refreshFails?.();
      if (fail instanceof Error) {
        throw fail;
      }
      if (fail) {
        return fail;
      }
      const sent = (req.parts.body as { refreshToken: string }).refreshToken;
      if (sent !== state.refreshToken) {
        return json(401, { code: 'REFRESH_REUSED' });
      }
      state.n += 1;
      state.valid = `A${state.n}`;
      state.refreshToken = `r${state.n}`;
      return json(200, { accessToken: state.valid, expiresIn: 900, refreshToken: state.refreshToken });
    }
    if (!req.endpoint.auth) {
      return json(401, { code: 'BAD_CREDENTIALS' });
    }
    return bearer(req) === state.valid ? json(200, { ok: true, token: bearer(req) }) : json(401);
  });
  return { state, ...t };
}

/** Client-side session storage (stands in for Keychain). */
function storage(initial: string | null) {
  const s = {
    refreshToken: initial,
    saved: [] as TokenPair[],
    expired: 0,
    cleared: 0,
  };
  configureSession({
    getRefreshToken: async () => s.refreshToken,
    saveTokens: async pair => {
      s.refreshToken = pair.refreshToken;
      s.saved.push(pair);
    },
    clearTokens: async () => {
      s.refreshToken = null;
      s.cleared += 1;
    },
    onSessionExpired: () => {
      s.expired += 1;
    },
  });
  return s;
}

async function signIn(access: string, refresh: string) {
  await setSession({ accessToken: access, refreshToken: refresh, expiresIn: 900 });
}

afterEach(() => {
  resetApiConfig();
  resetSessionForTests();
});

it('N concurrent 401s trigger exactly one refresh, then every request is retried once', async () => {
  const srv = server();
  configureApi({ transports: { http: srv.transport, mock: srv.transport } });
  const store = storage(null);
  await signIn('A0', 'r1'); // A0 is already expired on the server

  const results = await Promise.all(Array.from({ length: 5 }, () => api.call(endpoints.help.get)));

  expect(srv.state.refreshCalls).toBe(1);
  expect(results).toEqual(Array(5).fill({ ok: true, token: 'A2' }));
  expect(getAccessToken()).toBe('A2');
  expect(store.refreshToken).toBe('r2');
  // 5 first tries + 1 refresh + 5 retries
  expect(srv.calls).toHaveLength(11);
  expect(store.expired).toBe(0);
});

it('a 401 for a token that was already replaced retries with the new token, without refreshing again', async () => {
  const gate = deferred();
  const srv = server();
  // Hold request #1's response until after the refresh finished.
  const held = fakeTransport(async req => {
    if (req.endpoint.id === 'help.get' && bearer(req) === 'A0' && !held.calls.some(c => c.endpoint.id === 'auth.refresh')) {
      if (held.calls.filter(c => c.endpoint.id === 'help.get').length === 1) {
        await gate.promise;
      }
    }
    return srv.transport(req);
  });
  configureApi({ transports: { http: held.transport, mock: held.transport } });
  storage(null);
  await signIn('A0', 'r1');

  const slow = api.call(endpoints.help.get); // sent with A0, answer held
  await flush();
  await api.call(endpoints.help.get); // A0 → 401 → refresh → A2 → retry ok
  expect(srv.state.refreshCalls).toBe(1);

  gate.resolve(); // slow request now gets its 401 for A0
  await expect(slow).resolves.toEqual({ ok: true, token: 'A2' });
  expect(srv.state.refreshCalls).toBe(1);
});

it('a logout during a refresh drops the refresh result (no resurrected session)', async () => {
  const gate = deferred();
  const srv = server({ refreshGate: gate });
  configureApi({ transports: { http: srv.transport, mock: srv.transport } });
  const store = storage(null);
  await signIn('A0', 'r1');

  const p = api.call(endpoints.help.get);
  await flush(20);
  expect(srv.state.refreshCalls).toBe(1);
  await endSession();
  gate.resolve();

  await expect(p).rejects.toMatchObject({ code: SESSION_EXPIRED });
  expect(getAccessToken()).toBeNull();
  expect(store.refreshToken).toBeNull();
  expect(store.saved).toHaveLength(1); // only the sign-in
});

it('an offline refresh keeps the session', async () => {
  const srv = server({ refreshFails: () => new TypeError('Network request failed') });
  configureApi({ transports: { http: srv.transport, mock: srv.transport } });
  const store = storage(null);
  await signIn('A0', 'r1');

  await expect(api.call(endpoints.help.get)).rejects.toMatchObject({ kind: 'offline' });
  expect(store.expired).toBe(0);
  expect(store.cleared).toBe(0);
  expect(store.refreshToken).toBe('r1');
});

it('a 5xx refresh keeps the session', async () => {
  const srv = server({ refreshFails: () => json(503) });
  configureApi({ transports: { http: srv.transport, mock: srv.transport } });
  const store = storage(null);
  await signIn('A0', 'r1');
  await expect(api.call(endpoints.help.get)).rejects.toMatchObject({ status: 503 });
  expect(store.expired).toBe(0);
});

it('a rejected refresh expires the session once, however many requests failed', async () => {
  const srv = server({ refreshFails: () => json(401) });
  configureApi({ transports: { http: srv.transport, mock: srv.transport } });
  const store = storage(null);
  await signIn('A0', 'r1');

  const results = await Promise.allSettled(Array.from({ length: 4 }, () => api.call(endpoints.help.get)));
  expect(results.every(r => r.status === 'rejected')).toBe(true);
  expect(srv.state.refreshCalls).toBe(1);
  expect(store.expired).toBe(1);
  expect(store.refreshToken).toBeNull();
  expect(getAccessToken()).toBeNull();
});

it('a 401 on the retry expires the session once', async () => {
  const srv = server();
  // The server keeps refusing even the fresh token.
  const t = fakeTransport(req => (req.endpoint.id === 'auth.refresh' ? srv.transport(req) : json(401)));
  configureApi({ transports: { http: t.transport, mock: t.transport } });
  const store = storage(null);
  await signIn('A0', 'r1');

  await expect(api.call(endpoints.help.get)).rejects.toMatchObject({ status: 401 });
  expect(srv.state.refreshCalls).toBe(1);
  expect(store.expired).toBe(1);
  expect(t.calls.filter(c => c.endpoint.id === 'help.get')).toHaveLength(2);
});

it("a caller's abort while waiting for the refresh rejects only that caller", async () => {
  const gate = deferred();
  const srv = server({ refreshGate: gate });
  configureApi({ transports: { http: srv.transport, mock: srv.transport } });
  storage(null);
  await signIn('A0', 'r1');

  const ctrl = new AbortController();
  const cancelled = api.call(endpoints.help.get, { signal: ctrl.signal });
  const other = api.call(endpoints.help.get);
  await flush(20);
  ctrl.abort();
  await expect(cancelled).rejects.toMatchObject({ name: 'AbortError' });

  gate.resolve();
  await expect(other).resolves.toEqual({ ok: true, token: 'A2' });
  expect(srv.state.refreshCalls).toBe(1);
});

it('auth:false entries never trigger a refresh', async () => {
  const srv = server();
  configureApi({ transports: { http: srv.transport, mock: srv.transport } });
  storage(null);
  await signIn('A0', 'r1');
  await expect(
    api.call(endpoints.auth.login, {
      body: { email: 'a@b.c', password: 'wrong!', device: { pushToken: '', platform: 'android', locale: 'en' } },
    }),
  ).rejects.toMatchObject({ status: 401, code: 'BAD_CREDENTIALS' });
  expect(srv.state.refreshCalls).toBe(0);
});

it('the 401 retry reuses the same Idempotency-Key', async () => {
  const srv = server();
  configureApi({ transports: { http: srv.transport, mock: srv.transport } });
  storage(null);
  await signIn('A0', 'r1');
  await api.call(endpoints.messaging.send, { path: { id: 'c1' }, body: { text: 'hi' } });
  const sends = srv.calls.filter(c => c.endpoint.id === 'messaging.send');
  expect(sends).toHaveLength(2);
  expect(sends[0].headers['Idempotency-Key']).toBeDefined();
  expect(sends[1].headers['Idempotency-Key']).toBe(sends[0].headers['Idempotency-Key']);
});

it('at app start (no access token, stored refresh token) it refreshes before sending', async () => {
  const srv = server();
  configureApi({ transports: { http: srv.transport, mock: srv.transport } });
  storage('r1');

  await expect(api.call(endpoints.help.get)).resolves.toEqual({ ok: true, token: 'A2' });
  expect(srv.calls.map(c => c.endpoint.id)).toEqual(['auth.refresh', 'help.get']);
});

it('with no session at all it sends without a token and lets the server decide', async () => {
  const t = fakeTransport(() => json(200, { open: true }));
  configureApi({ transports: { http: t.transport, mock: t.transport } });
  storage(null);
  await expect(api.call(endpoints.help.get)).resolves.toEqual({ open: true });
  expect(t.calls[0].headers.Authorization).toBeUndefined();
});

it('at app start, concurrent calls share one bootstrap refresh', async () => {
  const srv = server();
  configureApi({ transports: { http: srv.transport, mock: srv.transport } });
  storage('r1');

  const results = await Promise.all(Array.from({ length: 4 }, () => api.call(endpoints.help.get)));
  expect(results).toEqual(Array(4).fill({ ok: true, token: 'A2' }));
  expect(srv.state.refreshCalls).toBe(1);
  expect(srv.calls.filter(c => c.endpoint.id === 'help.get')).toHaveLength(4); // no 401 round trips
});

describe('Refresh-Attempt-Id (C40)', () => {
  it('sends one id on the refresh and reuses it for the retry after a 503 REFRESH_RETRY_UNAVAILABLE, without signing out', async () => {
    let refreshes = 0;
    const srv = server({
      refreshFails: () => {
        refreshes += 1;
        return refreshes === 1 ? json(503, { code: 'REFRESH_RETRY_UNAVAILABLE' }) : (undefined as never);
      },
    });
    configureApi({ transports: { http: srv.transport, mock: srv.transport } });
    const store = storage(null);
    await signIn('A0', 'r1');

    await expect(api.call(endpoints.help.get)).resolves.toEqual({ ok: true, token: 'A2' });

    const ids = srv.calls.filter(c => c.endpoint.id === 'auth.refresh').map(c => c.headers['Refresh-Attempt-Id']);
    expect(ids).toHaveLength(2);
    expect(ids[0]).toMatch(/^[0-9a-f-]{36}$/);
    expect(ids[1]).toBe(ids[0]);
    expect(store.expired).toBe(0);
  });

  it('does not sign out when the 503 repeats: the request fails with the 503', async () => {
    const srv = server({ refreshFails: () => json(503, { code: 'REFRESH_RETRY_UNAVAILABLE' }) });
    configureApi({ transports: { http: srv.transport, mock: srv.transport } });
    const store = storage(null);
    await signIn('A0', 'r1');

    await expect(api.call(endpoints.help.get)).rejects.toMatchObject({ status: 503, code: 'REFRESH_RETRY_UNAVAILABLE' });
    expect(store.expired).toBe(0);
    expect(store.refreshToken).toBe('r1');
  });
});
