// Drawer keys whose screen has no backend endpoint yet (API-DRIFT §2b, ADR-051). In live and hybrid builds they
// leave `knownKeys`, so the drawer, Home tiles, Settings link, Help button and notification targets skip them.
// Mock builds keep them. Other missing endpoints are handled inside their screens (Home, agenda, gradebook, exams).
import { isEndpointAvailable } from '../api/availability';
import type { AnyEndpoint } from '../api/def';
import { endpoints } from '../api/endpoints';

const GATED: Record<string, readonly AnyEndpoint[]> = {
  help: [endpoints.help.get],
  reports: [endpoints.reports.teacher],
};

export function isDrawerKeyAvailable(key: string): boolean {
  return (GATED[key] ?? []).every(isEndpointAvailable);
}
