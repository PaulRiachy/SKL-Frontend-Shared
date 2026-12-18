// Detox launch args (C09): scenario, resetDb (db + session + device prefs), language; ignored in live builds.
import { LogBox } from 'react-native';
import Config from 'react-native-config';
import * as Keychain from 'react-native-keychain';
import * as LaunchArgs from 'react-native-launch-arguments';
import type { SessionUser } from '../../api/types/auth';
import { db, resetDb } from '../../mocks/db';
import { mockScenarioOverride, setMockScenario } from '../../mocks/scenarios';
import { prefs, userStorage } from '../../store/mmkv';
import { createSecureSession } from '../../store/secureSession';
import { applyLaunchArgs, launchArgsReady, readLaunchArgs, resetLaunchArgsForTests } from '../launchArgs';

const setArgs = (LaunchArgs as unknown as { __setArgs: (a: Record<string, unknown>) => void }).__setArgs;
const keychain = Keychain as unknown as typeof Keychain & { __reset: () => void };
const config = Config as unknown as Record<string, string | undefined>;
const user: SessionUser = { id: 'u-1041', fullName: 'Omar Haddad', roles: ['student'], studentId: 'stu-1041', children: [], homeroomClassId: null };

beforeEach(() => {
  setArgs({});
  keychain.__reset();
  resetDb();
  setMockScenario(null);
  resetLaunchArgsForTests();
  userStorage.clearAll();
  prefs.remove('language');
  prefs.remove('appearance');
});

afterAll(() => {
  setArgs({});
  setMockScenario(null);
  config.API_MODE = 'mock';
});

describe('readLaunchArgs', () => {
  it('keeps only valid values (Detox sends strings; the lib JSON-parses them)', () => {
    setArgs({ mockScenario: 'errors', resetDb: 'true', language: 'ar', stubBiometrics: 'ok', stubPush: { screen: 'Grades' }, other: 'x' });
    expect(readLaunchArgs()).toEqual({ mockScenario: 'errors', resetDb: true, language: 'ar', stubBiometrics: 'ok', stubPush: { screen: 'Grades' } });
    setArgs({ mockScenario: 'chaos', resetDb: false, language: 'de', stubBiometrics: 'yes', stubPush: 'x' });
    expect(readLaunchArgs()).toEqual({});
  });
});

describe('applyLaunchArgs', () => {
  it('does nothing without args', async () => {
    const ignore = jest.spyOn(LogBox, 'ignoreAllLogs').mockImplementation(() => {});
    prefs.set('language', 'fr');
    expect(applyLaunchArgs('student')).toEqual({});
    expect(ignore).not.toHaveBeenCalled();
    ignore.mockRestore();
    await launchArgsReady();
    expect(mockScenarioOverride()).toBeNull();
    expect(prefs.get('language')).toBe('fr');
  });

  it('sets the mock scenario and silences LogBox (a Detox run)', () => {
    const ignore = jest.spyOn(LogBox, 'ignoreAllLogs').mockImplementation(() => {});
    setArgs({ mockScenario: 'empty' });
    applyLaunchArgs('student');
    expect(mockScenarioOverride()).toBe('empty');
    expect(ignore).toHaveBeenCalledWith(true);
    ignore.mockRestore();
  });

  it('resetDb: fresh db, no stored session, no user data, default device prefs', async () => {
    const s = createSecureSession('student');
    s.stageUser(user);
    await s.save({ accessToken: 'at', expiresIn: 900, refreshToken: 'rt-1' });
    userStorage.set('activeChild', 'stu-1');
    prefs.set('language', 'ar');
    prefs.set('appearance', 'dark');
    prefs.set('biometrics', 'on');
    db.sessions.push({ familyId: 'f', userId: 'u-1041', gen: 0, revoked: false } as (typeof db.sessions)[number]);

    setArgs({ resetDb: true });
    applyLaunchArgs('student');
    await launchArgsReady();

    expect(db.sessions).toEqual([]);
    expect(await createSecureSession('student').read()).toBeNull();
    expect(userStorage.getAllKeys()).toEqual([]);
    expect(prefs.get('language')).toBeUndefined();
    expect(prefs.get('appearance')).toBeUndefined();
    expect(prefs.get('biometrics')).toBeUndefined();
  });

  it('language: sets the override (after resetDb cleared it)', () => {
    setArgs({ resetDb: true, language: 'ar' });
    applyLaunchArgs('student');
    expect(prefs.get('language')).toBe('ar');
  });

  it('is ignored in live builds', () => {
    config.API_MODE = 'live';
    setArgs({ mockScenario: 'errors', language: 'fr' });
    expect(applyLaunchArgs('student')).toEqual({});
    expect(mockScenarioOverride()).toBeNull();
    expect(prefs.get('language')).toBeUndefined();
    config.API_MODE = 'mock';
  });
});
