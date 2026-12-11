// The Keychain entry: refresh token + user snapshot, one serial queue, cached reads.
import * as Keychain from 'react-native-keychain';
import type { SessionUser } from '../../api/types/auth';
import { createSecureSession, sessionServiceFor } from '../secureSession';

const keychain = Keychain as unknown as typeof Keychain & { __reset: () => void };
const user: SessionUser = { id: 'u-1041', fullName: 'Omar Haddad', roles: ['student'], studentId: 'stu-1041', children: [], homeroomClassId: null };
const pair = (rt: string) => ({ accessToken: 'at', expiresIn: 900, refreshToken: rt });

beforeEach(() => {
  keychain.__reset();
  jest.clearAllMocks();
});

describe('secureSession', () => {
  it('stores the refresh token with the user snapshot in one entry per app', async () => {
    const s = createSecureSession('student');
    s.stageUser(user);
    await s.save(pair('rt-1'));
    const raw = await Keychain.getGenericPassword({ service: sessionServiceFor('student') });
    expect(raw && JSON.parse(raw.password)).toEqual({ v: 1, refreshToken: 'rt-1', user });
    // A new process reads it back.
    expect(await createSecureSession('student').read()).toEqual({ refreshToken: 'rt-1', user });
    // Another app (role) has its own entry.
    expect(await createSecureSession('parent').read()).toBeNull();
  });

  it('keeps the user across rotations', async () => {
    const s = createSecureSession('student');
    s.stageUser(user);
    await s.save(pair('rt-1'));
    await s.save(pair('rt-2'));
    expect(await createSecureSession('student').read()).toEqual({ refreshToken: 'rt-2', user });
    expect(await s.handlers().getRefreshToken()).toBe('rt-2');
  });

  it('reads the Keychain once, then answers from memory', async () => {
    const s = createSecureSession('student');
    await s.handlers().getRefreshToken();
    await s.handlers().getRefreshToken();
    expect(Keychain.getGenericPassword).toHaveBeenCalledTimes(1);
  });

  it('a save queued before a clear never brings the token back', async () => {
    const s = createSecureSession('student');
    s.stageUser(user);
    const saving = s.save(pair('rt-late'));
    const clearing = s.clear();
    await Promise.all([saving, clearing]);
    expect(await createSecureSession('student').read()).toBeNull();
    expect(await s.read()).toBeNull();
  });

  it('wipes an unreadable entry and starts signed out', async () => {
    await Keychain.setGenericPassword('skl', 'not json', { service: sessionServiceFor('student') });
    expect(await createSecureSession('student').read()).toBeNull();
    expect(await Keychain.getGenericPassword({ service: sessionServiceFor('student') })).toBe(false);
  });
});
