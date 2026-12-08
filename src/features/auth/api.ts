// §6a password-recovery hooks (spec-auth.md #4 #5, spec-screens #02). Sign-in, refresh and logout go
// through AuthProvider (useAuth), not here.
import { useMutation } from '@tanstack/react-query';
import { api } from '../../api/client';
import { endpoints } from '../../api/endpoints';
import type { ForgotPasswordRequest, ResetPasswordRequest } from '../../api/types/auth';

/** #4: 202 with the same answer for unknown emails. 400 invalid email, 429 limit. */
export function useForgotPassword() {
  return useMutation({
    mutationFn: (body: ForgotPasswordRequest) => api.call(endpoints.auth.forgotPassword, { body }),
  });
}

/** #5: 204. 400 bad or expired token, 422 password policy. */
export function useResetPassword() {
  return useMutation({
    mutationFn: (body: ResetPasswordRequest) => api.call(endpoints.auth.resetPassword, { body }),
  });
}
