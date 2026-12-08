// Sign-in field checks done on the phone before any request (prototype doLogin: email shape, 6+ chars).
// The server stays the authority (400/401); these only save a round trip and show inline messages.

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const MIN_PASSWORD_LENGTH = 6;

export function isValidEmail(value: string): boolean {
  return EMAIL_RE.test(value.trim());
}

export interface SignInFieldErrors {
  email?: 'auth.emailInvalid';
  password?: 'auth.passwordShort';
}

export function validateSignIn(email: string, password: string): SignInFieldErrors {
  const errors: SignInFieldErrors = {};
  if (!isValidEmail(email)) {
    errors.email = 'auth.emailInvalid';
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    errors.password = 'auth.passwordShort';
  }
  return errors;
}
