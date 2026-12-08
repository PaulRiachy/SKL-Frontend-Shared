// Mock scenarios (API-LAYER §4): default | empty | errors | slow | offline.
// - offline, slow and errors are applied by the transport (api/transport/mock.ts).
// - empty is applied by handlers: lists go through `listOrEmpty`.
// Choice: `setMockScenario()` (Detox `mockScenario` launch arg, dev/launchArgs.ts) wins over MOCK_SCENARIO from the env.
// No native imports here (the Postman export loads it in Node).
import type { MockRequest } from '../api/transport/mockRegistry';
import type { MockScenario } from '../utils/env';

export const MOCK_SCENARIOS: readonly MockScenario[] = ['default', 'empty', 'errors', 'slow', 'offline'];

let override: MockScenario | null = null;

export function setMockScenario(scenario: MockScenario | null): void {
  override = scenario;
}

export function mockScenarioOverride(): MockScenario | null {
  return override;
}

/** Lists come back empty in the `empty` scenario, so every EmptyState is visible. */
export function listOrEmpty<T>(req: Pick<MockRequest, 'scenario'>, list: T[]): T[] {
  return req.scenario === 'empty' ? [] : list;
}

export function isEmpty(req: Pick<MockRequest, 'scenario'>): boolean {
  return req.scenario === 'empty';
}
