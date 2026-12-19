// "Not available" entries (ADR-049, C40): a live or hybrid build never sends them.
import { isEndpointAvailable, NOT_AVAILABLE } from '../availability';
import { api, configureApi, resetApiConfig } from '../client';
import { def, defineRegistry } from '../def';
import { endpoints } from '../endpoints';
import { fakeTransport, json, setEnv } from '../__testutils__/fakeTransport';

const reg = defineRegistry({
  test: {
    gone: def()({ method: 'GET', path: '/gone', live: true, auth: false, available: false }),
    here: def()({ method: 'GET', path: '/here', live: true, auth: false }),
  },
});

afterEach(() => {
  setEnv({ API_MODE: 'mock' });
  resetApiConfig();
});

it('every real entry is available by default', () => {
  expect(endpoints.auth.login.available).toBe(true);
  expect(reg.test.gone.available).toBe(false);
});

it.each(['live', 'hybrid'])('%s: rejects with NOT_AVAILABLE and sends nothing', async mode => {
  setEnv({ API_MODE: mode });
  const t = fakeTransport(() => json(200, {}));
  configureApi({ transports: { http: t.transport, mock: t.transport } });
  await expect(api.call(reg.test.gone)).rejects.toMatchObject({ code: NOT_AVAILABLE });
  expect(t.calls).toHaveLength(0);
  await expect(api.call(reg.test.here)).resolves.toEqual({});
  expect(t.calls).toHaveLength(1);
});

it('mock keeps the feature (the mock answers)', async () => {
  setEnv({ API_MODE: 'mock' });
  expect(isEndpointAvailable(reg.test.gone)).toBe(true);
  const t = fakeTransport(() => json(200, { mock: true }));
  configureApi({ transports: { http: t.transport, mock: t.transport } });
  await expect(api.call(reg.test.gone)).resolves.toEqual({ mock: true });
});

// C45: the 13 endpoints the backend does not have (API-DRIFT §2a pending 7, §2b parked 6).
const MISSING = [
  endpoints.home.student,
  endpoints.home.teacher,
  endpoints.config.badges,
  endpoints.agenda.forClass,
  endpoints.agenda.remind,
  endpoints.gradebook.updateAssessment,
  endpoints.gradebook.deleteAssessment,
  endpoints.help.get,
  endpoints.help.contactSupport,
  endpoints.reports.teacher,
  endpoints.reports.export,
  endpoints.exams.autoGrade,
  endpoints.exams.submissions,
];

it('the 13 missing endpoints are switched off in live builds and kept in mock builds', async () => {
  expect(MISSING.every(e => !e.available)).toBe(true);
  setEnv({ API_MODE: 'live' });
  expect(MISSING.some(isEndpointAvailable)).toBe(false);
  setEnv({ API_MODE: 'mock' });
  expect(MISSING.every(isEndpointAvailable)).toBe(true);
});

it('live: a missing endpoint is refused before any request, whatever the hook', async () => {
  setEnv({ API_MODE: 'live' });
  const t = fakeTransport(() => json(200, {}));
  configureApi({ transports: { http: t.transport, mock: t.transport } });
  for (const e of MISSING) {
    await expect(api.call(e as never, {} as never)).rejects.toMatchObject({ code: NOT_AVAILABLE });
  }
  expect(t.calls).toHaveLength(0);
});
