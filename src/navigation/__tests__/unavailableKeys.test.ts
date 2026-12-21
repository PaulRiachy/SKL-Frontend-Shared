// C45: Reports (#79) has no backend endpoint (API-DRIFT §2b): live builds drop its drawer key. Help reads the CMS config (ADR-070).
import { setEnv } from '../../api/__testutils__/fakeTransport';
import { isDrawerKeyAvailable } from '../unavailableKeys';

afterEach(() => setEnv({ API_MODE: 'mock' }));

it.each(['live', 'hybrid'])('%s: reports leaves the drawer, other keys stay', mode => {
  setEnv({ API_MODE: mode });
  expect(isDrawerKeyAvailable('help')).toBe(true);
  expect(isDrawerKeyAvailable('reports')).toBe(false);
  expect(isDrawerKeyAvailable('grades')).toBe(true);
});

it('mock keeps every key', () => {
  setEnv({ API_MODE: 'mock' });
  expect(isDrawerKeyAvailable('help')).toBe(true);
  expect(isDrawerKeyAvailable('reports')).toBe(true);
});
