// C07: db reset, scenarios, CMS ETag and files against the real mock transport.
import { api, configureApi } from '../../api/client';
import { endpoints } from '../../api/endpoints';
import { createMemoryEtagStore } from '../../api/etagStore';
import { mockTransport, configureMock } from '../../api/transport/mock';
import type { TransportResponse } from '../../api/transport/types';
import { db, resetDb } from '../db';
import { setMockScenario } from '../scenarios';
import { DEMO_LOGINS } from '../seed/people';
import { readUpload } from '../handlers/files';
import { signInAs, setupMockBackend } from '../__testutils__/mockApi';

setupMockBackend();

describe('db', () => {
  it('resetDb restores the seed in place', async () => {
    const ref = db;
    db.users[0].phone = '+1555';
    db.devices.push({ userId: 'x', familyId: 'f', pushToken: 't', platform: 'android', locale: 'en' });
    resetDb();
    expect(db).toBe(ref);
    expect(db.users[0].phone).toBe('+96170204041');
    expect(db.devices).toEqual([]);
  });
});

describe('scenarios', () => {
  it('errors: GETs answer 500 with a traceId, mutations their documented 4xx, sign-in still works', async () => {
    setMockScenario('errors');
    await signInAs(DEMO_LOGINS.student);
    await expect(api.call(endpoints.config.profile)).rejects.toMatchObject({
      kind: 'http',
      status: 500,
      traceId: expect.stringMatching(/^mock-/),
    });
    await expect(api.call(endpoints.config.updateProfile, { body: { phone: '+96170000000' } })).rejects.toMatchObject({
      status: 403,
      code: 'FIELD_MANAGED_BY_SCHOOL',
    });
  });

  it('empty: lists come back empty, objects keep their shape', async () => {
    await signInAs(DEMO_LOGINS.teacher);
    setMockScenario('empty');
    const home = await api.call(endpoints.home.teacher, { query: { date: '2026-11-16' } });
    expect(home.todaysClasses).toEqual([]);
    expect(home.needsAttention).toEqual([]);
    expect((await api.call(endpoints.help.get)).faqs).toEqual([]);
  });

  it('offline: the call fails as AppError offline', async () => {
    await signInAs(DEMO_LOGINS.student);
    setMockScenario('offline');
    await expect(api.call(endpoints.config.profile)).rejects.toMatchObject({ kind: 'offline' });
  });

  it('slow: uses the slow latency', async () => {
    await signInAs(DEMO_LOGINS.student);
    configureMock({ slowLatencyMs: [40, 40] });
    setMockScenario('slow');
    const start = Date.now();
    await api.call(endpoints.config.profile);
    expect(Date.now() - start).toBeGreaterThanOrEqual(35);
  });
});

describe('GET /cms/config ETag', () => {
  it('answers 304 to a matching If-None-Match, and the client returns the cached body', async () => {
    await signInAs(DEMO_LOGINS.student);
    const statuses: number[] = [];
    configureApi({
      etagStore: createMemoryEtagStore(),
      transports: {
        http: mockTransport,
        mock: async req => {
          const res: TransportResponse = await mockTransport(req);
          statuses.push(res.status);
          return res;
        },
      },
    });
    const args = { query: { role: 'student', locale: 'en' } } as const;
    const first = await api.call(endpoints.config.cms, args);
    const second = await api.call(endpoints.config.cms, args);
    expect(statuses).toEqual([200, 304]);
    expect(second).toEqual(first);
  });

  it('400 for an unknown role or locale', async () => {
    await signInAs(DEMO_LOGINS.student);
    await expect(api.call(endpoints.config.cms, { query: { role: 'admin' as never, locale: 'en' } })).rejects.toMatchObject({
      status: 400,
    });
  });
});

describe('files', () => {
  const rnForm = (parts: object[]) => ({ getParts: () => parts }) as unknown as FormData;

  it('reads React Native FormData parts', () => {
    expect(
      readUpload(rnForm([{ fieldName: 'file', uri: 'file:///a.jpg', name: 'a.jpg', type: 'image/jpeg' }, { fieldName: 'purpose', string: 'submission' }])),
    ).toEqual({ file: { uri: 'file:///a.jpg', name: 'a.jpg', type: 'image/jpeg' }, purpose: 'submission' });
  });

  it('upload → 201 {fileId}; get → the local URI as a 10-minute link', async () => {
    await signInAs(DEMO_LOGINS.student);
    const form = rnForm([
      { fieldName: 'file', uri: 'file:///hw.pdf', name: 'hw.pdf', type: 'application/pdf' },
      { fieldName: 'purpose', string: 'submission' },
    ]);
    const up = await api.call(endpoints.files.upload, { body: form });
    expect(up).toEqual({ fileId: expect.any(String), contentType: 'application/pdf', sizeKb: expect.any(Number) });
    const link = await api.call(endpoints.files.get, { path: { fileId: up.fileId } });
    expect(link).toMatchObject({ url: 'file:///hw.pdf', name: 'hw.pdf', contentType: 'application/pdf', expiresAt: '2026-11-16T07:51:00.000Z' });
  });

  it('FileAccess: another user gets 403 unless the file is published to everyone', async () => {
    db.files.push({ fileId: 'f-t', ownerId: 'u-301', purpose: 'material', uri: 'file:///m.pdf', name: 'm.pdf', contentType: 'application/pdf', sizeBytes: 1 });
    await signInAs(DEMO_LOGINS.student);
    await expect(api.call(endpoints.files.get, { path: { fileId: 'f-t' } })).rejects.toMatchObject({ status: 403 });
    db.files.find(f => f.fileId === 'f-t')!.audience = 'all';
    await expect(api.call(endpoints.files.get, { path: { fileId: 'f-t' } })).resolves.toMatchObject({ url: 'file:///m.pdf' });
  });

  it('415 for a video outside materials, 404 for an unknown file', async () => {
    await signInAs(DEMO_LOGINS.student);
    const video = rnForm([
      { fieldName: 'file', uri: 'file:///v.mp4', name: 'v.mp4', type: 'video/mp4' },
      { fieldName: 'purpose', string: 'submission' },
    ]);
    await expect(api.call(endpoints.files.upload, { body: video })).rejects.toMatchObject({ status: 415 });
    await expect(api.call(endpoints.files.get, { path: { fileId: 'nope' } })).rejects.toMatchObject({ status: 404 });
  });
});
