// ADR-001: each app serves ONE role. A user whose roles[] lacks the app's role is refused: "This account
// isn't a {role} account", nothing is stored and no further endpoint is called.
import type { SessionUser } from '../api/types/auth';
import type { Role } from '../theme/roleThemes';

export type RoleGateResult = { ok: true } | { ok: false; code: 'WRONG_ROLE' };

export function roleGate(user: Pick<SessionUser, 'roles'>, appRole: Role): RoleGateResult {
  return Array.isArray(user.roles) && user.roles.includes(appRole) ? { ok: true } : { ok: false, code: 'WRONG_ROLE' };
}
