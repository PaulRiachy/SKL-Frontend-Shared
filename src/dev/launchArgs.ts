// Detox launch args (C09, API-LAYER §4). `device.launchApp({ launchArgs: { mockScenario, resetDb, language } })`
// reaches the app as Android intent extras, read through react-native-launch-arguments.
// Ignored in live builds (mock and hybrid apply them: hybrid is how Phase 7 runs a module's Detox flow).
// - mockScenario: default | empty | errors | slow | offline → setMockScenario()
// - resetDb: true → fresh mock db AND no stored session, so every e2e test starts signed out
// - language: en | ar | fr → the app language override (call before initI18n; Arabic restarts once, rtl.ts)
// - stubPicker: true → the attachment picker returns a fixed PDF without opening the system UI (C16)
// - stubExternal: true → links (report-card PDF) are recorded instead of leaving the app (C17)
// - stubDownload: true → "Save offline" records a fake copy without blob-util or the network (C18)
// - stubBiometrics: 'ok' | 'cancel' → the fingerprint/face prompt is skipped and answers that (C21)
// - stubPush: '<JSON payload>' → starts as if a push with this data had been tapped (C39)
// Any of them means a Detox run: LogBox is silenced so its toast never covers a tap target (Detox turns
// animations off, which makes Reanimated warn about reduced motion on every launch).
import { LogBox } from 'react-native';
import { LaunchArguments } from 'react-native-launch-arguments';
import { isLanguage, type Language } from '../i18n/languages';
import { offerTap } from '../features/push/tapInbox';
import { resetDb } from '../mocks/db';
import { cancelMockReplies } from '../mocks/realtime';
import { MOCK_SCENARIOS, setMockScenario } from '../mocks/scenarios';
import { prefs, userStorage } from '../store/mmkv';
import { createSecureSession } from '../store/secureSession';
import type { Role } from '../theme';
import { apiMode, type MockScenario } from '../utils/env';

export interface SklLaunchArgs {
  mockScenario?: MockScenario;
  resetDb?: boolean;
  language?: Language;
  stubPicker?: boolean;
  stubExternal?: boolean;
  stubDownload?: boolean;
  stubBiometrics?: 'ok' | 'cancel';
  stubPush?: object;
}

/** Reads and validates the args. Unknown or malformed values are dropped. Never throws. */
export function readLaunchArgs(): SklLaunchArgs {
  let raw: Record<string, unknown>;
  try {
    raw = LaunchArguments.value<Record<string, unknown>>();
  } catch {
    return {}; // module not linked (e.g. an older build): no args
  }
  const out: SklLaunchArgs = {};
  const scenario = raw.mockScenario;
  if (typeof scenario === 'string' && (MOCK_SCENARIOS as readonly string[]).includes(scenario)) {
    out.mockScenario = scenario as MockScenario;
  }
  if (raw.resetDb === true || raw.resetDb === 'true') {
    out.resetDb = true;
  }
  if (typeof raw.language === 'string' && isLanguage(raw.language)) {
    out.language = raw.language;
  }
  if (raw.stubPicker === true || raw.stubPicker === 'true') {
    out.stubPicker = true;
  }
  if (raw.stubExternal === true || raw.stubExternal === 'true') {
    out.stubExternal = true;
  }
  if (raw.stubDownload === true || raw.stubDownload === 'true') {
    out.stubDownload = true;
  }
  if (raw.stubBiometrics === 'ok' || raw.stubBiometrics === 'cancel') {
    out.stubBiometrics = raw.stubBiometrics;
  }
  if (raw.stubPush && typeof raw.stubPush === 'object') {
    // sent as JSON, already parsed by the lib
    out.stubPush = raw.stubPush;
  }
  return out;
}

let ready: Promise<void> = Promise.resolve();
let applied: SklLaunchArgs = {};

/**
 * Applies the args once at app start (index.js, BEFORE initI18n so `language` is picked up). Synchronous parts (scenario, db,
 * MMKV) happen now; the Keychain wipe is async, so `AuthProvider` awaits `launchArgsReady()` before
 * reading the stored session.
 */
export function applyLaunchArgs(role: Role): SklLaunchArgs {
  if (apiMode() === 'live') {
    applied = {};
    return applied;
  }
  applied = readLaunchArgs();
  if (Object.keys(applied).length > 0) {
    LogBox.ignoreAllLogs(true);
  }
  if (applied.mockScenario) {
    setMockScenario(applied.mockScenario);
  }
  if (applied.resetDb) {
    resetDb();
    cancelMockReplies();
    userStorage.clearAll();
    // Device prefs too, so a test never inherits Arabic or dark mode from the previous one.
    prefs.remove('language');
    prefs.remove('appearance');
    // The Keychain entry of the biometric unlock does nothing without its pref.
    prefs.remove('biometrics');
    ready = createSecureSession(role)
      .clear()
      .catch(() => undefined);
  }
  if (applied.language) {
    prefs.set('language', applied.language);
  }
  if (applied.stubPush) {
    offerTap({ id: 'stubPush', data: applied.stubPush }, { unique: false });
  }
  return applied;
}

/** Resolves once the launch args have been applied (immediately when there were none). */
export function launchArgsReady(): Promise<void> {
  return ready;
}

/** The args applied at start (for the language override in index.js and for tests). */
export function appliedLaunchArgs(): SklLaunchArgs {
  return applied;
}

/** Tests only. */
export function resetLaunchArgsForTests(): void {
  ready = Promise.resolve();
  applied = {};
}
