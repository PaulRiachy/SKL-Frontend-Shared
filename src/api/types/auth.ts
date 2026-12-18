// §6a Auth, session and devices (docs/reference/spec-auth.md, spec-screens.md #01 #02 #35 #36).
import type { Role } from '../../theme/roleThemes';
import type { Locale, Platform, Uuid } from './common';

export interface DeviceInfo {
  /** FCM token, unique to one account. Null only when Firebase gave none in time (C39). */
  pushToken: string | null;
  platform: Platform;
  locale: Locale;
}

export interface LoginRequest {
  email: string;
  password: string;
  device: DeviceInfo;
}

export interface LinkedChild {
  studentId: Uuid;
  fullName: string;
  className: string;
}

export interface SessionUser {
  id: Uuid;
  fullName: string;
  roles: Role[];
  studentId: Uuid | null;
  homeroomClassId: Uuid | null;
  /** Linked children (parents); empty for other roles. The spec marks no `?` here. */
  children: LinkedChild[];
}

/** The token pair returned by login and refresh. `expiresIn` is in seconds (900). */
export interface TokenPair {
  accessToken: string;
  expiresIn: number;
  refreshToken: string;
}

export interface LoginResponse extends TokenPair {
  user: SessionUser;
}

export interface RefreshRequest {
  refreshToken: string;
}

export type RefreshResponse = TokenPair;

export interface LogoutRequest {
  refreshToken: string;
}

export interface ForgotPasswordRequest {
  email: string;
  locale: Locale;
}

/** 202, the same answer for unknown emails. */
export interface ForgotPasswordResponse {
  message: string;
  expiresInMinutes: number;
}

export interface ResetPasswordRequest {
  email: string;
  token: string;
  newPassword: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

export type RegisterDeviceRequest = DeviceInfo;
