import { api, configureApi, resetApiConfig, transportKind } from '../client';
import { def, defineRegistry } from '../def';
import { endpoints } from '../endpoints';
import { createMemoryEtagStore } from '../etagStore';
import { resetSessionForTests, setSession } from '../session';
import { clearMockHandlers, mockTransport, registerMockHandler, resetMockOptions, configureMock } from '../transport/mock';
import { fakeTransport, json, setEnv } from '../__testutils__/fakeTransport';
import type { Transport } from '../transport/types';
import type { HelpSchool } from '../types/help';

const helpSchool: HelpSchool = { name: 'S', location: 'L', officeHours: [], phone: '+9611', email: 'a@b.c' };

// A live entry for hybrid routing.
const extra = defineRegistry({
  test: {
    liveOne: def()({ method: 'GET', path: '/live-one', live: true, auth: false }),
    mockOne: def()({ method: 'GET', path: '/mock-one', live: false, auth: false }),
  },
});

afterEach(() => {
  setEnv({ API_MODE: 'mock', MOCK_SCENARIO: undefined });
  resetApiConfig();
  resetSessionForTests();
  clearMockHandlers();
  resetMockOptions();
});

describe('mode routing', () => {
  function routed(mode: string) {
    setEnv({ API_MODE: mode });
    return [transportKind(extra.test.mockOne), transportKind(extra.test.liveOne)];
  }

  it('mock sends everything to the mock transport', () => {
    expect(routed('mock')).toEqual(['mock', 'mock']);
  });
  it('live sends everything over HTTP', () => {
    expect(routed('live')).toEqual(['http', 'http']);
  });
  it('hybrid sends only live entries over HTTP', () => {
    expect(routed('hybrid')).toEqual(['mock', 'http']);
  });
  it('treats an unknown mode as mock', () => {
    expect(routed('banana')).toEqual(['mock', 'mock']);
  });

  it('actually calls the chosen transport', async () => {
    const http = fakeTransport(() => json(200, { via: 'http' }));
    const mock = fakeTransport(() => json(200, { via: 'mock' }));
    configureApi({ transports: { http: http.transport, mock: mock.transport } });
    setEnv({ API_MODE: 'hybrid' });
    await expect(api.call(extra.test.liveOne)).resolves.toEqual({ via: 'http' });
    await expect(api.call(extra.test.mockOne)).resolves.toEqual({ via: 'mock' });
  });
});

describe('request building', () => {
  it('sends method, url, JSON body and headers', async () => {
    const t = fakeTransport(() => json(201, { id: 'm1', at: '2026-11-16T07:41:00Z' }));
    configureApi({ transports: { http: t.transport, mock: t.transport } });
    await setSession({ accessToken: 'A', refreshToken: 'r', expiresIn: 900 });
    await api.call(endpoints.messaging.send, { path: { id: 'c 1' }, body: { text: 'hi' }, idempotencyKey: 'key-1' });
    const req = t.calls[0];
    expect(req.method).toBe('POST');
    expect(req.url).toBe('/conversations/c%201/messages');
    expect(req.body).toBe('{"text":"hi"}');
    expect(req.headers).toMatchObject({
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: 'Bearer A',
      'Idempotency-Key': 'key-1',
    });
    expect(req.parts).toEqual({ path: { id: 'c 1' }, query: {}, body: { text: 'hi' } });
  });

  it('generates an Idempotency-Key only for idempotent entries', async () => {
    const t = fakeTransport(() => json(201, {}));
    configureApi({ transports: { http: t.transport, mock: t.transport } });
    await api.call(endpoints.homework.handIn, { path: { homeworkId: 'h' }, body: { fileIds: ['f'] } });
    await api.call(endpoints.homework.requestRedo, { path: { submissionId: 's' }, body: { reason: 'r' } });
    expect(t.calls[0].headers['Idempotency-Key']).toMatch(/^[0-9a-f-]{36}$/);
    expect(t.calls[1].headers['Idempotency-Key']).toBeUndefined();
  });

  it('sends no Authorization on auth:false entries', async () => {
    const t = fakeTransport(() => json(202, { message: 'ok', expiresInMinutes: 30 }));
    configureApi({ transports: { http: t.transport, mock: t.transport } });
    await setSession({ accessToken: 'A', refreshToken: 'r', expiresIn: 900 });
    await api.call(endpoints.auth.forgotPassword, { body: { email: 'a@b.c', locale: 'en' } });
    expect(t.calls[0].headers.Authorization).toBeUndefined();
  });

  it('passes FormData through untouched for multipart', async () => {
    const t = fakeTransport(() => json(201, { fileId: 'f', contentType: 'image/png', sizeKb: 1 }));
    configureApi({ transports: { http: t.transport, mock: t.transport } });
    const form = new FormData();
    await api.call(endpoints.files.upload, { body: form });
    expect(t.calls[0].body).toBe(form);
    expect(t.calls[0].headers['Content-Type']).toBeUndefined();
  });
});

describe('responses', () => {
  function respondWith(t: Transport) {
    configureApi({ transports: { http: t, mock: t } });
  }

  it('returns undefined for 204', async () => {
    respondWith(fakeTransport(() => json(204)).transport);
    await expect(api.call(endpoints.notifications.markAllRead)).resolves.toBeUndefined();
  });

  it('throws an AppError for non-2xx', async () => {
    respondWith(fakeTransport(() => json(403, { code: 'NOT_LINKED', traceId: 'tr' })).transport);
    await expect(api.call(endpoints.home.student, { path: { studentId: 'x' } })).rejects.toMatchObject({
      kind: 'http',
      status: 403,
      code: 'NOT_LINKED',
      traceId: 'tr',
    });
  });

  it('throws INVALID_RESPONSE for a 200 that is not JSON', async () => {
    respondWith(fakeTransport(() => ({ status: 200, headers: {}, text: '<html>' })).transport);
    await expect(api.call(extra.test.mockOne)).rejects.toMatchObject({ kind: 'unknown', code: 'INVALID_RESPONSE' });
  });

  it('maps a fetch TypeError to offline', async () => {
    respondWith(async () => {
      throw new TypeError('Network request failed');
    });
    await expect(api.call(extra.test.mockOne)).rejects.toMatchObject({ kind: 'offline' });
  });

  it('maps other transport exceptions to unknown', async () => {
    respondWith(async () => {
      throw new Error('boom');
    });
    await expect(api.call(extra.test.mockOne)).rejects.toMatchObject({ kind: 'unknown' });
  });

  it('times out with kind timeout', async () => {
    respondWith(
      req =>
        new Promise((_, reject) => {
          req.signal.addEventListener('abort', () => reject(Object.assign(new Error('aborted'), { name: 'AbortError' })));
        }),
    );
    await expect(api.call(extra.test.mockOne, { timeoutMs: 5 })).rejects.toMatchObject({ kind: 'timeout' });
  });

  it("re-throws the caller's abort as an AbortError (a cancel, not an AppError)", async () => {
    respondWith(
      req =>
        new Promise((_, reject) => {
          req.signal.addEventListener('abort', () => reject(Object.assign(new Error('aborted'), { name: 'AbortError' })));
        }),
    );
    const ctrl = new AbortController();
    const p = api.call(extra.test.mockOne, { signal: ctrl.signal });
    ctrl.abort();
    await expect(p).rejects.toMatchObject({ name: 'AbortError' });
  });

  it('does not send at all when the signal is already aborted', async () => {
    const t = fakeTransport(() => json(200, {}));
    respondWith(t.transport);
    const ctrl = new AbortController();
    ctrl.abort();
    await expect(api.call(extra.test.mockOne, { signal: ctrl.signal })).rejects.toMatchObject({ name: 'AbortError' });
    expect(t.calls).toHaveLength(0);
  });
});

describe('ETag (config.cms)', () => {
  it('stores the ETag, sends If-None-Match and turns a 304 into the cached body', async () => {
    const body = { cmsVersion: 7 };
    const t = fakeTransport(req =>
      req.headers['If-None-Match'] === '"v7"' ? json(304) : json(200, body, { etag: '"v7"' }),
    );
    configureApi({ transports: { http: t.transport, mock: t.transport }, etagStore: createMemoryEtagStore() });
    const args = { query: { role: 'student', locale: 'en' } } as const;
    await expect(api.call(endpoints.config.cms, args)).resolves.toEqual(body);
    await expect(api.call(endpoints.config.cms, args)).resolves.toEqual(body);
    expect(t.calls[0].headers['If-None-Match']).toBeUndefined();
    expect(t.calls[1].headers['If-None-Match']).toBe('"v7"');
    expect(t.calls[1].url).toBe('/cms/config?role=student&locale=en');
  });

  it('keys the cache by full URL (role and locale)', async () => {
    const t = fakeTransport(() => json(200, {}, { etag: '"x"' }));
    configureApi({ transports: { http: t.transport, mock: t.transport }, etagStore: createMemoryEtagStore() });
    await api.call(endpoints.config.cms, { query: { role: 'student', locale: 'en' } });
    await api.call(endpoints.config.cms, { query: { role: 'student', locale: 'ar' } });
    expect(t.calls[1].headers['If-None-Match']).toBeUndefined();
  });

  it('ignores ETags on other entries', async () => {
    const t = fakeTransport(() => json(200, {}, { etag: '"x"' }));
    configureApi({ transports: { http: t.transport, mock: t.transport } });
    await api.call(extra.test.mockOne);
    await api.call(extra.test.mockOne);
    expect(t.calls[1].headers['If-None-Match']).toBeUndefined();
  });
});

describe('mock transport (dispatch only in C06)', () => {
  it('answers 501 NOT_MOCKED for an entry without a handler', async () => {
    await expect(api.call(extra.test.mockOne)).rejects.toMatchObject({ status: 501, code: 'NOT_MOCKED' });
  });

  it('dispatches to the registered handler with the unserialised parts', async () => {
    const seen: unknown[] = [];
    // A local untyped entry: every registry entry is typed now (C37).
    const untyped = def()({ method: 'GET', path: '/x-untyped?termId=&classId=', live: false });
    registerMockHandler(untyped, req => {
      seen.push(req.path, req.query);
      return { body: [{ id: 'h1', note: undefined }] };
    });
    await expect(
      api.call(untyped, { query: { classId: 'c1', termId: 't1' } }),
    ).resolves.toEqual([{ id: 'h1' }]); // undefined fields are omitted, like on the wire
    expect(seen).toEqual([{}, { classId: 'c1', termId: 't1' }]);
  });

  it('returns handler status codes as AppErrors', async () => {
    registerMockHandler(endpoints.homework.handIn, () => ({
      status: 409,
      body: { status: 409, code: 'ALREADY_SUBMITTED' } as never,
    }));
    await expect(
      api.call(endpoints.homework.handIn, { path: { homeworkId: 'h' }, body: { fileIds: [] } }),
    ).rejects.toMatchObject({ status: 409, code: 'ALREADY_SUBMITTED' });
  });

  it('turns a throwing handler into a 500, not offline', async () => {
    const err = jest.spyOn(console, 'error').mockImplementation(() => {});
    registerMockHandler(extra.test.mockOne, () => {
      throw new Error('bug');
    });
    await expect(api.call(extra.test.mockOne)).rejects.toMatchObject({ kind: 'http', status: 500 });
    err.mockRestore();
  });

  it('throws offline in the offline scenario', async () => {
    registerMockHandler(extra.test.mockOne, () => ({ body: { school: helpSchool, faqs: [], supportCategories: null } }));
    setEnv({ MOCK_SCENARIO: 'offline' });
    await expect(api.call(extra.test.mockOne)).rejects.toMatchObject({ kind: 'offline' });
  });

  it('applies latency and can be aborted during it', async () => {
    configureMock({ latencyMs: [50, 50] });
    registerMockHandler(extra.test.mockOne, () => ({ body: { school: helpSchool, faqs: [], supportCategories: null } }));
    const ctrl = new AbortController();
    const p = api.call(extra.test.mockOne, { signal: ctrl.signal });
    ctrl.abort();
    await expect(p).rejects.toMatchObject({ name: 'AbortError' });
  });

  it('is the default mock transport', () => {
    expect(typeof mockTransport).toBe('function');
  });
});
