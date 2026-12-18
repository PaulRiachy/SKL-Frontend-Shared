import { AppError } from '../../api/errors';
import { loginErrorKey } from '../loginError';

describe('loginErrorKey', () => {
  it('uses the code when the server sends a known one', () => {
    expect(loginErrorKey(new AppError({ kind: 'http', status: 403, code: 'ACCOUNT_FORBIDDEN' }))).toBe('errors.ACCOUNT_FORBIDDEN');
    expect(loginErrorKey(new AppError({ kind: 'http', status: 423 }))).toBe('errors.ACCOUNT_LOCKED');
  });

  it('reads a bare 401 / 403 as sign-in failures, not "session ended" / "no access"', () => {
    expect(loginErrorKey(new AppError({ kind: 'http', status: 401 }))).toBe('errors.INVALID_CREDENTIALS');
    expect(loginErrorKey(new AppError({ kind: 'http', status: 403 }))).toBe('errors.ACCOUNT_FORBIDDEN');
  });

  it('falls back to the common mapping for the rest', () => {
    expect(loginErrorKey(new AppError({ kind: 'http', status: 429 }))).toBe('errors.RATE_LIMITED');
    expect(loginErrorKey(new AppError({ kind: 'offline' }))).toBe('errors.NETWORK');
  });
});
