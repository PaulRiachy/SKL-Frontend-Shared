// C45: Help (#37) and Reports (#79) have no backend endpoint (API-DRIFT §2b): live builds drop their drawer keys.
import { setEnv } from '../../api/__testutils__/fakeTransport';
import { isDrawerKeyAvailable } from '../unavailableKeys';

afterEach(() => setEnv({ API_MODE: 'mock' }));

it.each(['live', 'hybrid'])('%s: help and reports leave the drawer, other keys stay', mode => {
  setEnv({ API_MODE: mode });
  expect(isDrawerKeyAvailable('help')).toBe(false);
  expect(isDrawerKeyAvailable('reports')).toBe(false);
  expect(isDrawerKeyAvailable('grades')).toBe(true);
});

it('mock keeps every key', () => {
  setEnv({ API_MODE: 'mock' });
  expect(isDrawerKeyAvailable('help')).toBe(true);
  expect(isDrawerKeyAvailable('reports')).toBe(true);
});
