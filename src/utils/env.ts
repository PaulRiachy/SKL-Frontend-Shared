// Build-time environment (react-native-config, .env.mock | .env.hybrid | .env.live).
// Read on every call (not cached at module load) so tests can switch modes.
import Config from 'react-native-config';

export type ApiMode = 'mock' | 'hybrid' | 'live';

export function apiMode(): ApiMode {
  const mode = Config.API_MODE;
  return mode === 'hybrid' || mode === 'live' ? mode : 'mock';
}

/** The app's role from the env file (`APP_ROLE`), or undefined when unset (tests). */
export function envAppRole(): 'student' | 'parent' | 'teacher' | undefined {
  const r = Config.APP_ROLE;
  return r === 'student' || r === 'parent' || r === 'teacher' ? r : undefined;
}

export function isMockMode(): boolean {
  return apiMode() === 'mock';
}

/**
 * The card gateway outside mock mode (`PAYMENT_GATEWAY`): `sandbox` = the backend's SandboxPaymentGateway, which takes
 * test tokens and charges nothing (ADR-071). Unset: no card form.
 */
export function paymentGateway(): 'sandbox' | undefined {
  return Config.PAYMENT_GATEWAY === 'sandbox' ? 'sandbox' : undefined;
}

/** Gateway root, no /api or /v1 (ADR-026): the gateway adds /api. Emulator: http://10.0.2.2:5000 · phone: http://localhost:5000 + adb reverse (API-LAYER §3). */
export const DEFAULT_API_BASE_URL = 'http://localhost:5000';

export function apiBaseUrl(): string {
  return (Config.API_BASE_URL || DEFAULT_API_BASE_URL).replace(/\/+$/, '');
}

export type MockScenario = 'default' | 'empty' | 'errors' | 'slow' | 'offline';
const SCENARIOS: readonly MockScenario[] = ['default', 'empty', 'errors', 'slow', 'offline'];

/** `MOCK_SCENARIO` from the env file. The Detox `mockScenario` launch arg (C09, dev/launchArgs.ts) overrides it. */
export function envMockScenario(): MockScenario {
  const s = Config.MOCK_SCENARIO as MockScenario | undefined;
  return s && SCENARIOS.includes(s) ? s : 'default';
}
