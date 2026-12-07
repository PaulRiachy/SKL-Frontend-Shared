# 6a. Auth, session and devices (Combined Spec v2.0 §6a)

> Extracted in C02 from `Docs/SKL Combined Specification v2.0.pdf` §6 (rules verbatim). Registry keys are our proposal for `src/api/endpoints.ts` (API-LAYER §1). The PDF is the authority.
Paths are relative to /api/v1. Full request/response examples: see spec-screens.md (screen #NN).

| # | Registry key | Method | Path | Roles | Tag | Request → response · rules | Screens |
|---|---|---|---|---|---|---|---|
| 1 | auth.login | POST | /auth/login | anon | | {email, password, device:{pushToken, platform, locale}} → {accessToken, expiresIn: 900, refreshToken, user:{id, fullName, roles[], studentId?, homeroomClassId?, children:[{studentId, fullName, className}]}} . Errors 400, 401, 403 (disabled/no role), 423 locked, 429. | #01 |
| 2 | auth.refresh | POST | /auth/refresh | anon | NEW | {refreshToken} → new access + refresh pair. Rotation; reusing an old token revokes the whole family. | #01 |
| 3 | auth.logout | POST | /auth/logout | any | | {refreshToken} → 204. Revokes the refresh token and removes this device's push token. The app clears local state even on 401 or offline. | #35 |
| 4 | auth.forgotPassword | POST | /auth/forgot-password | anon | | {email, locale} → 202, the same answer for unknown emails. The link expires in 30 min. | #02 |
| 5 | auth.resetPassword | POST | /auth/reset-password | anon | | {email, token, newPassword} → 204. 400 bad token, 422 policy. | #02 |
| 6 | auth.changePassword | POST | /auth/change-password | any | | {currentPassword, newPassword} (confirmation checked on the phone) → 204. Updates the security stamp and revokes every refresh token; the app returns to sign-in. | #36 |
| 7 | auth.registerDevice | PUT | /me/devices | any | NEW | {pushToken, platform, locale} → 204. Called after sign-in and when the language or token changes. Push and email text use this locale. | #01 |

Section 6 note (applies to all modules): All paths are relative to /api/v1 . NEW = not in any source, added to close a gap or carry a decision. CHANGED = merged or reshaped from several sources. Section 7 lists every source endpoint and where it went.
