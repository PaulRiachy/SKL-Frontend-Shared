// Push notifications while the app runs (C39, ARCHITECTURE §11). Below AuthProvider, for the app's lifetime.
// - Signed in (also a restored session): permission → FCM token → PUT /me/devices; again on a new token or language.
//   Login already carries the token when Firebase answers in time (AuthProvider); this covers every other case.
// - 403 DEVICE_FORBIDDEN: the token still belongs to the previous account → a new token, one retry.
// - Offline: tried again on reconnect. Never an error on screen: push is an extra.
// - Signing out deletes the token, the notifications and the reminders (pushLogoutCleanup, wired in AppRoot).
import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';
import { onlineManager, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/client';
import { endpoints } from '../../api/endpoints';
import { useAuth } from '../../auth/AuthProvider';
import { useLanguage } from '../../i18n/I18nProvider';
import type { Language } from '../../i18n/languages';
import { isReminderId } from '../../services/localReminders';
import {
  cancelAllNotifications,
  ensureChannels,
  initialNotificationPress,
  onNotificationPress,
  requestNotificationPermission,
} from '../../services/notifications';
import {
  deletePushToken,
  getPushToken,
  initialPush,
  isPushTokenStale,
  onForegroundPush,
  onPushOpened,
  onPushTokenRefresh,
} from '../../services/push';
import { apiMode } from '../../utils/env';
import { showPush, takeBackgroundArrivals } from './background';
import { withFreshToken } from './deviceToken';
import { parsePush } from './payload';
import { refreshAfterPush } from './refresh';
import { offerTap } from './tapInbox';

const ignore = () => undefined;

/** Signing out must not wait on Firebase: offline, the deletion is retried later (services/push.ts). */
export function pushLogoutCleanup(): void {
  deletePushToken().catch(ignore);
  cancelAllNotifications().catch(ignore);
}

async function sendToken(pushToken: string, locale: Language): Promise<void> {
  await api.call(endpoints.auth.registerDevice, {
    body: { pushToken, platform: Platform.OS === 'ios' ? 'ios' : 'android', locale },
  });
}

/** Returns the token the server now has. */
async function registerDevice(locale: Language, alreadySent: string | null): Promise<string> {
  const token = await getPushToken();
  if (token === alreadySent) {
    return token;
  }
  return (await withFreshToken(token, t => sendToken(t, locale))).token;
}

function useDeviceRegistration(): void {
  const { state } = useAuth();
  const { language } = useLanguage();
  const userId = state.status === 'signedIn' ? state.user.id : null;

  useEffect(() => {
    if (state.status === 'signedOut' && isPushTokenStale()) {
      deletePushToken().catch(ignore);
    }
  }, [state.status]);

  useEffect(() => {
    if (!userId) {
      return undefined;
    }
    let active = true;
    let sent: string | null = null;
    let failed = false;
    let chain = Promise.resolve();
    const run = () => {
      chain = chain.then(async () => {
        if (!active) {
          return;
        }
        try {
          sent = await registerDevice(language, sent);
          failed = false;
          if (apiMode() !== 'live') {
            console.info(`[push] token ${sent}`); // for test pushes from the Firebase console
          }
        } catch {
          failed = true;
        }
      });
    };
    (async () => {
      await ensureChannels().catch(ignore);
      await requestNotificationPermission().catch(ignore); // refused: still registered, the user may allow it later
      run();
    })();
    const offs = [
      onPushTokenRefresh(run),
      onlineManager.subscribe(online => {
        if (online && failed) {
          run();
        }
      }),
    ];
    return () => {
      active = false;
      offs.forEach(off => off());
    };
  }, [userId, language]);
}

function usePushEvents(): void {
  const client = useQueryClient();
  useEffect(() => {
    const offs = [
      onForegroundPush(push => {
        showPush(push).catch(ignore);
        refreshAfterPush(client, parsePush(push.data)).catch(ignore);
      }),
      onPushOpened(offerTap),
      onNotificationPress(press => offerTap(press, { unique: !isReminderId(press.id) })),
    ];
    const appState = AppState.addEventListener('change', next => {
      if (next === 'active' && takeBackgroundArrivals()) {
        refreshAfterPush(client).catch(ignore);
      }
    });
    initialPush().then(push => push && offerTap(push)).catch(ignore);
    initialNotificationPress()
      .then(press => press && offerTap(press, { unique: !isReminderId(press.id) }))
      .catch(ignore);
    return () => {
      offs.forEach(off => off());
      appState.remove();
    };
  }, [client]);
}

export function PushProvider({ children }: { children: React.ReactNode }) {
  useDeviceRegistration();
  usePushEvents();
  return <>{children}</>;
}
