// Biometric unlock (C21, ADR-029). Device-only: Settings turns it on, then a cold start with a saved session
// shows the lock screen until a fingerprint or face is accepted (AuthProvider).
// The check is the system's: a separate Keychain/Keystore entry that can only be read after a strong
// biometric scan (the OS accepts a scan made in the last 5 seconds). The entry holds no secret; the refresh
// token keeps its own entry (store/secureSession), so this gates the app, it does not re-encrypt the session.
// It belongs to the saved session: signing out turns it off (AuthProvider), so a phone whose biometrics were
// removed can never lock someone out twice.
// Detox: the `stubBiometrics` launch arg answers 'ok' or 'cancel' without the system prompt.
import * as Keychain from 'react-native-keychain';
import { appliedLaunchArgs } from '../dev/launchArgs';
import { prefs } from '../store/mmkv';
import type { Role } from '../theme/roleThemes';

export interface BiometricPromptText {
  title: string;
  cancel: string;
}

export type BiometricResult =
  | 'ok'
  /** The user closed the prompt, it timed out, or the scan failed: they can try again. */
  | 'failed'
  /** No biometrics on this phone any more, or the entry is gone: only signing in again helps. */
  | 'unavailable';

const serviceFor = (role: Role) => `skl.${role}.unlock`;

export function isBiometricUnlockOn(): boolean {
  return prefs.get('biometrics') === 'on';
}

/** A strong biometric (fingerprint or face) is enrolled on this phone. */
export async function canUseBiometrics(): Promise<boolean> {
  if (appliedLaunchArgs().stubBiometrics) {
    return true;
  }
  try {
    return (await Keychain.getSupportedBiometryType()) !== null;
  } catch {
    return false;
  }
}

async function scan(role: Role, prompt: BiometricPromptText): Promise<BiometricResult> {
  const stub = appliedLaunchArgs().stubBiometrics;
  if (stub) {
    return stub === 'ok' ? 'ok' : 'failed';
  }
  if (!(await canUseBiometrics())) {
    return 'unavailable';
  }
  try {
    const entry = await Keychain.getGenericPassword({
      service: serviceFor(role),
      accessControl: Keychain.ACCESS_CONTROL.BIOMETRY_ANY,
      authenticationPrompt: prompt,
    });
    return entry ? 'ok' : 'unavailable';
  } catch {
    return 'failed';
  }
}

/** Turns it on, but only after a successful scan. */
export async function enableBiometrics(role: Role, prompt: BiometricPromptText): Promise<BiometricResult> {
  if (!appliedLaunchArgs().stubBiometrics) {
    if (!(await canUseBiometrics())) {
      return 'unavailable';
    }
    try {
      await Keychain.setGenericPassword('skl', 'unlock', {
        service: serviceFor(role),
        accessControl: Keychain.ACCESS_CONTROL.BIOMETRY_ANY,
        accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
        authenticationPrompt: prompt,
      });
    } catch {
      await disableBiometrics(role);
      return 'failed';
    }
  }
  const result = await scan(role, prompt);
  if (result === 'ok') {
    prefs.set('biometrics', 'on');
  } else {
    await disableBiometrics(role);
  }
  return result;
}

export async function disableBiometrics(role: Role): Promise<void> {
  prefs.remove('biometrics');
  await Keychain.resetGenericPassword({ service: serviceFor(role) }).catch(() => undefined);
}

/** The lock screen's scan. */
export function unlockWithBiometrics(role: Role, prompt: BiometricPromptText): Promise<BiometricResult> {
  return scan(role, prompt);
}
