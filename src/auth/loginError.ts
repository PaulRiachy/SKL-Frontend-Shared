// Sign-in error → message key. The spec gives login only statuses (400/401/403/423/429); the codes
// (INVALID_CREDENTIALS, ACCOUNT_FORBIDDEN, ACCOUNT_FORBIDDEN…) are our proposal (ADR-012), so a bare status must
// still read right on the sign-in screen: a 401 here is a wrong password, not "your session has ended".
import { errorMessageKey, isAppError, KNOWN_ERROR_CODES } from '../api/errors';

export function loginErrorKey(error: unknown): string {
  if (isAppError(error) && error.kind === 'http' && !(error.code && (KNOWN_ERROR_CODES as readonly string[]).includes(error.code))) {
    if (error.status === 401) {
      return 'errors.INVALID_CREDENTIALS';
    }
    if (error.status === 403) {
      return 'errors.ACCOUNT_FORBIDDEN';
    }
  }
  return errorMessageKey(error);
}
