// The mock backend (API-LAYER §4). `installMocks()` once at app start when API_MODE is not `live`
// (index.js), and in Jest. Registers every handler, sets the latency and the scenario resolver:
// setMockScenario() override → MOCK_SCENARIO env → default.
import { configureMock } from '../api/transport/mock';
import type { MockOptions } from '../api/transport/mock';
import { envMockScenario } from '../utils/env';
import { registerAllHandlers } from './handlers';
import { mockScenarioOverride } from './scenarios';

export function installMocks(opts: Partial<MockOptions> = {}): void {
  registerAllHandlers();
  configureMock({
    latencyMs: [200, 600],
    scenario: () => mockScenarioOverride() ?? envMockScenario(),
    ...opts,
  });
}

export { db, resetDb, find } from './db';
export { mockClock, MOCK_NOW_ISO } from './clock';
export { setMockScenario, MOCK_SCENARIOS } from './scenarios';
export { expireAccessTokens } from './auth';
export { DEMO_LOGINS } from './seed/people';
export { mockHub, setMockReplyDelay, resetMockRealtime, cancelMockReplies } from './realtime';
