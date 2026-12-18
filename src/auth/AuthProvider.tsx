// Auth and session (ARCHITECTURE §6, ADR-001, ADR-011, ADR-013).
// - Boot: the Keychain entry holds the refresh token + a user snapshot. A wrong-role or unreadable entry
//   is wiped. Otherwise the shared refresh runs while the splash shows (at most BOOT_REFRESH_DEADLINE_MS):
//   refused → signed out ("session ended"); offline, 5xx or slow → signed in from the snapshot (the
//   refresh keeps running and the first queries join it).
// - Sign-in: login → roleGate BEFORE anything is stored (ADR-001: a wrong role calls nothing else) →
//   Keychain → signed in. Login carries the push token (C39); PushProvider registers it again when it changes.
// - Sign-out: POST /auth/logout WITH the token (errors ignored, short deadline) → endSession() →
//   signed out (the drawer unmounts) → THEN the user's data is wiped (query cache, file links, ETag/CMS
//   cache, `skl.user` MMKV, registered cleanups). Wiping while the drawer is mounted would refetch with
//   no token and raise a false "session expired". Language and appearance (`skl.prefs`) are kept.
// - Biometric unlock (C21, ADR-029): with it on, a boot that finds a session stops at `locked` before any
//   request; `unlock()` resumes it. Signing out (any reason) turns it off.
// - Password changed (spec #36): the server has already revoked every session, so leave without a logout call.
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Platform } from 'react-native';
import type { QueryClient } from '@tanstack/react-query';
import { api, etagStore } from '../api/client';
import { endpoints } from '../api/endpoints';
import { isAppError, SESSION_EXPIRED } from '../api/errors';
import { clearFileUrlCache } from '../api/files';
import { configureSession, endSession, refreshOnce, setSession } from '../api/session';
import type { LoginResponse, SessionUser } from '../api/types/auth';
import { launchArgsReady } from '../dev/launchArgs';
import { withFreshToken } from '../features/push/deviceToken';
import { useRole } from '../hooks/useRole';
import { currentLanguage } from '../i18n';
import {
  disableBiometrics,
  isBiometricUnlockOn,
  unlockWithBiometrics,
  type BiometricPromptText,
  type BiometricResult,
} from '../services/biometrics';
import { deletePushToken, getPushToken } from '../services/push';
import { userStorage } from '../store/mmkv';
import { createSecureSession, type SecureSession } from '../store/secureSession';
import type { Role } from '../theme/roleThemes';
import { roleGate } from './roleGate';

/** How long the splash waits for the boot refresh before entering with the stored user. */
export const BOOT_REFRESH_DEADLINE_MS = 4_000;
/** Logout is best effort: never keep the user waiting longer than this. */
export const LOGOUT_DEADLINE_MS = 5_000;
/** Signing in never waits longer than this for Firebase; PushProvider registers the token later. */
export const PUSH_TOKEN_DEADLINE_MS = 3_000;

export type SignOutReason = 'loggedOut' | 'expired' | 'passwordChanged';

export type AuthState =
  | { status: 'booting' }
  /** A saved session waiting for the fingerprint or face (C21). */
  | { status: 'locked'; user: SessionUser }
  | { status: 'signedOut'; reason?: SignOutReason }
  | { status: 'signedIn'; user: SessionUser };

export type SignInResult =
  | { ok: true; user: SessionUser }
  | { ok: false; reason: 'wrongRole' }
  | { ok: false; reason: 'error'; error: unknown };

export interface AuthContextValue {
  state: AuthState;
  /** The signed-in user, or null. */
  user: SessionUser | null;
  signIn(email: string, password: string): Promise<SignInResult>;
  signOut(): Promise<void>;
  /** After a 204 from change-password: back to sign-in, which says so. */
  passwordChanged(): Promise<void>;
  /** Lock screen: 'ok' resumes the boot. */
  unlock(prompt: BiometricPromptText): Promise<BiometricResult>;
}

type Cleanup = () => void | Promise<void>;
const logoutCleanups = new Set<Cleanup>();

/**
 * Later cards plug their own per-user state in here (offline index C18, SignalR C20, active child C23).
 * Runs on logout and on session expiry, after the signed-in screens are gone. Returns an unregister.
 */
export function registerLogoutCleanup(fn: Cleanup): () => void {
  logoutCleanups.add(fn);
  return () => {
    logoutCleanups.delete(fn);
  };
}

/** Everything that belongs to the signed-in user. Device prefs (language, appearance) stay. */
async function wipeUserData(queryClient: QueryClient, role: Role): Promise<void> {
  disableBiometrics(role).catch(() => undefined); // the pref goes at once; nothing here waits for the Keychain
  await queryClient.cancelQueries().catch(() => undefined);
  queryClient.clear();
  clearFileUrlCache();
  etagStore().clear();
  userStorage.clearAll();
  for (const fn of [...logoutCleanups]) {
    try {
      await fn();
    } catch {
      // One failing cleanup must not stop the others.
    }
  }
}

function withDeadline<T>(p: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const deadline = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => reject(new Error('deadline')), ms);
  });
  return Promise.race([p, deadline]).finally(() => clearTimeout(timer));
}

const AuthContext = createContext<AuthContextValue | null>(null);

export interface AuthProviderProps {
  /** The app's single QueryClient: cleared on logout and expiry. */
  queryClient: QueryClient;
  /** Tests: a different session store. Default: the Keychain entry of the app's role. */
  secureSession?: SecureSession;
  bootDeadlineMs?: number;
  logoutDeadlineMs?: number;
  children: React.ReactNode;
}

export function AuthProvider({
  queryClient,
  secureSession,
  bootDeadlineMs = BOOT_REFRESH_DEADLINE_MS,
  logoutDeadlineMs = LOGOUT_DEADLINE_MS,
  children,
}: AuthProviderProps) {
  const role = useRole();
  const [secure] = useState<SecureSession>(() => secureSession ?? createSecureSession(role));
  const [state, setState] = useState<AuthState>({ status: 'booting' });
  const stateRef = useRef(state);
  stateRef.current = state;
  /** Any change of session (sign-in, sign-out, expiry) invalidates a boot still running. */
  const bootGen = useRef(0);
  const signingOut = useRef(false);
  const wipePending = useRef(false);
  /** Resumes the boot that waits on the lock screen. */
  const resumeBoot = useRef<(() => void) | null>(null);

  const onExpired = useRef<() => void>(() => {});
  onExpired.current = () => {
    if (signingOut.current) {
      return; // logout is already tearing the session down
    }
    bootGen.current += 1;
    if (stateRef.current.status === 'signedOut') {
      wipeUserData(queryClient, role).catch(() => undefined);
      return;
    }
    wipePending.current = true;
    setState({ status: 'signedOut', reason: 'expired' });
  };

  const configure = useCallback(() => {
    configureSession({ ...secure.handlers(), onSessionExpired: () => onExpired.current() });
  }, [secure]);

  // Wired at first render too: nothing below fetches before boot, but be safe.
  useState(configure);
  useEffect(() => {
    configure();
    return () => configureSession({});
  }, [configure]);

  // Boot (StrictMode-safe: the cleanup bumps the generation, so the first run's result is dropped).
  useEffect(() => {
    const gen = ++bootGen.current;
    const current = () => gen === bootGen.current;
    (async () => {
      await launchArgsReady(); // Detox `resetDb` wipes the Keychain first (C09)
      const stored = await secure.read();
      if (!current()) {
        return;
      }
      if (!stored) {
        // Also covers an app killed in the middle of a logout.
        userStorage.clearAll();
        disableBiometrics(role).catch(() => undefined);
        setState({ status: 'signedOut' });
        return;
      }
      if (!roleGate(stored.user, role).ok) {
        await secure.clear();
        if (current()) {
          userStorage.clearAll();
          disableBiometrics(role).catch(() => undefined);
          setState({ status: 'signedOut' });
        }
        return;
      }
      if (isBiometricUnlockOn()) {
        const unlocked = new Promise<void>(resolve => {
          resumeBoot.current = resolve;
        });
        setState({ status: 'locked', user: stored.user });
        await unlocked; // never settles when the user logs out instead: that bumps the generation
        if (!current()) {
          return;
        }
        setState({ status: 'booting' });
      }
      try {
        await withDeadline(refreshOnce(), bootDeadlineMs);
      } catch (e) {
        if (isAppError(e) && e.code === SESSION_EXPIRED) {
          return; // onSessionExpired already signed out
        }
        // Offline, 5xx or past the deadline: enter with the stored user.
      }
      if (current()) {
        setState({ status: 'signedIn', user: stored.user });
      }
    })();
    return () => {
      bootGen.current += 1;
    };
  }, [secure, role, bootDeadlineMs]);

  // Wipe AFTER the commit that unmounted the signed-in screens.
  useEffect(() => {
    if (state.status === 'signedOut' && wipePending.current) {
      wipePending.current = false;
      wipeUserData(queryClient, role).catch(() => undefined);
    }
  }, [state, queryClient, role]);

  const signIn = useCallback(
    async (email: string, password: string): Promise<SignInResult> => {
      let res: LoginResponse;
      try {
        const login = (pushToken: string | null) =>
          api.call(endpoints.auth.login, {
            body: {
              email: email.trim(),
              password,
              device: { pushToken, platform: Platform.OS === 'ios' ? 'ios' : 'android', locale: currentLanguage() },
            },
          });
        // The backend's device check seems to require a token at login (API-DRIFT §7).
        const token = await withDeadline(getPushToken(), PUSH_TOKEN_DEADLINE_MS).catch(() => null);
        res = token ? (await withFreshToken(token, login)).result : await login(null);
      } catch (error) {
        return { ok: false, reason: 'error', error };
      }
      if (!roleGate(res.user, role).ok) {
        // ADR-001: nothing stored, no further endpoint called. The server tied the token to that account: drop it.
        deletePushToken().catch(() => undefined);
        return { ok: false, reason: 'wrongRole' };
      }
      bootGen.current += 1;
      try {
        secure.stageUser(res.user);
        await setSession(res);
      } catch (error) {
        await endSession().catch(() => undefined);
        return { ok: false, reason: 'error', error };
      }
      setState({ status: 'signedIn', user: res.user });
      return { ok: true, user: res.user };
    },
    [role, secure],
  );

  const unlock = useCallback(
    async (prompt: BiometricPromptText): Promise<BiometricResult> => {
      const result = await unlockWithBiometrics(role, prompt);
      if (result === 'ok' && stateRef.current.status === 'locked') {
        resumeBoot.current?.();
        resumeBoot.current = null;
      }
      return result;
    },
    [role],
  );

  const leave = useCallback(async (reason: 'loggedOut' | 'passwordChanged') => {
    if (signingOut.current) {
      return;
    }
    signingOut.current = true;
    bootGen.current += 1;
    try {
      const stored = reason === 'loggedOut' ? await secure.read() : null;
      if (stored) {
        // With the token still in place (auth: true); a failure must not block leaving. If the access
        // token had expired, withAuth rotates first and logout then carries the pre-rotation token: the
        // server treats that as reuse and revokes the whole family, which is still a logout (ADR-013).
        await withDeadline(
          api.call(endpoints.auth.logout, { body: { refreshToken: stored.refreshToken }, timeoutMs: logoutDeadlineMs }),
          logoutDeadlineMs,
        ).catch(() => undefined);
      }
      await endSession().catch(() => undefined);
    } finally {
      wipePending.current = true;
      setState({ status: 'signedOut', reason });
      signingOut.current = false;
    }
  }, [secure, logoutDeadlineMs]);

  const signOut = useCallback(() => leave('loggedOut'), [leave]);
  const passwordChanged = useCallback(() => leave('passwordChanged'), [leave]);

  const value = useMemo<AuthContextValue>(
    () => ({ state, user: state.status === 'signedIn' ? state.user : null, signIn, signOut, passwordChanged, unlock }),
    [state, signIn, signOut, passwordChanged, unlock],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth() must be used inside <AuthProvider>');
  }
  return ctx;
}
