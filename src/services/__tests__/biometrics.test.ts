// C21 biometric unlock: on only after a good scan; every way to end up off leaves nothing behind.
import * as Keychain from 'react-native-keychain';
import { prefs } from '../../store/mmkv';
import { canUseBiometrics, disableBiometrics, enableBiometrics, isBiometricUnlockOn, unlockWithBiometrics } from '../biometrics';

const keychain = Keychain as unknown as typeof Keychain & { __reset: () => void; __entries: Map<string, unknown> };
const supported = Keychain.getSupportedBiometryType as jest.Mock;
const read = Keychain.getGenericPassword as jest.Mock;
const write = Keychain.setGenericPassword as jest.Mock;
const prompt = { title: 'Unlock', cancel: 'Cancel' };
const SERVICE = 'skl.student.unlock';

beforeEach(() => {
  keychain.__reset();
  prefs.remove('biometrics');
});

it('enable: scans, stores a protected entry with no secret, turns the pref on', async () => {
  expect(await enableBiometrics('student', prompt)).toBe('ok');
  expect(isBiometricUnlockOn()).toBe(true);
  expect(write).toHaveBeenLastCalledWith(
    'skl',
    'unlock',
    expect.objectContaining({ service: SERVICE, accessControl: 'BiometryAny', authenticationPrompt: prompt }),
  );
  expect(await unlockWithBiometrics('student', prompt)).toBe('ok');
});

it.each([
  ['the prompt is canceled while writing', () => write.mockRejectedValueOnce(new Error('canceled'))],
  ['the scan fails while reading', () => read.mockRejectedValueOnce(new Error('canceled'))],
])('enable stays off when %s', async (_name, arrange) => {
  arrange();
  expect(await enableBiometrics('student', prompt)).toBe('failed');
  expect(isBiometricUnlockOn()).toBe(false);
  expect(keychain.__entries.has(SERVICE)).toBe(false);
});

it('no biometrics on the phone: unavailable, nothing written', async () => {
  supported.mockResolvedValueOnce(null).mockResolvedValueOnce(null);
  expect(await canUseBiometrics()).toBe(false);
  expect(await enableBiometrics('student', prompt)).toBe('unavailable');
  expect(keychain.__entries.size).toBe(0);
});

it('unlock: a missing entry is unavailable, a canceled prompt can be tried again', async () => {
  expect(await unlockWithBiometrics('student', prompt)).toBe('unavailable');
  await enableBiometrics('student', prompt);
  read.mockRejectedValueOnce(new Error('canceled'));
  expect(await unlockWithBiometrics('student', prompt)).toBe('failed');
  expect(isBiometricUnlockOn()).toBe(true);
});

it('disable removes the pref and the entry', async () => {
  await enableBiometrics('student', prompt);
  await disableBiometrics('student');
  expect(isBiometricUnlockOn()).toBe(false);
  expect(keychain.__entries.has(SERVICE)).toBe(false);
});
