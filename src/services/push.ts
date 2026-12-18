// Firebase Cloud Messaging (C39, ADR-048): the only file that imports @react-native-firebase.
// Auto-init is off (firebase.json), so a phone gets a token only when someone signs in.
import {
  deleteToken,
  getInitialNotification,
  getMessaging,
  getToken,
  onMessage,
  onNotificationOpenedApp,
  onTokenRefresh,
  setBackgroundMessageHandler,
  type RemoteMessage,
} from '@react-native-firebase/messaging';
import { prefs } from '../store/mmkv';

export interface PushMessage {
  /** FCM message id: unique per push. */
  id: string;
  title?: string;
  body?: string;
  channel?: string;
  data: Record<string, unknown>;
  /** It has a `notification` block: Android shows it itself while the app is in the background. */
  shownBySystem: boolean;
}

const text = (v: unknown): string | undefined => (typeof v === 'string' && v ? v : undefined);

function toPush(m: RemoteMessage): PushMessage {
  const data = m.data ?? {};
  return {
    id: m.messageId ?? `push-${Date.now()}`,
    title: m.notification?.title ?? text(data.title),
    body: m.notification?.body ?? text(data.body) ?? text(data.text),
    channel: m.notification?.android?.channelId,
    data,
    shownBySystem: !!m.notification,
  };
}

// One token operation at a time: a quick sign-in must not read the token a sign-out is still deleting.
let queue: Promise<unknown> = Promise.resolve();
function inOrder<T>(job: () => Promise<T>): Promise<T> {
  const run = queue.then(job, job);
  queue = run.catch(() => undefined);
  return run;
}

async function remove(): Promise<void> {
  prefs.set('pushTokenStale', 'on'); // offline, the deletion fails: retried before the next token or at the next start
  await deleteToken(getMessaging());
  prefs.remove('pushTokenStale');
}

/** A token is unique to one account on the server, so it never outlives the session. */
export function deletePushToken(): Promise<void> {
  return inOrder(remove);
}

/** A sign-out could not delete the token (offline). */
export const isPushTokenStale = (): boolean => prefs.get('pushTokenStale') === 'on';

export function getPushToken(): Promise<string> {
  return inOrder(async () => {
    if (isPushTokenStale()) {
      await remove();
    }
    return getToken(getMessaging());
  });
}

export const onPushTokenRefresh = (listener: () => void): (() => void) =>
  onTokenRefresh(getMessaging(), () => listener());

export const onForegroundPush = (listener: (push: PushMessage) => void): (() => void) =>
  onMessage(getMessaging(), m => listener(toPush(m)));

/** Register once, before the first render (index.js). */
export function onBackgroundPush(listener: (push: PushMessage) => Promise<void>): void {
  setBackgroundMessageHandler(getMessaging(), m => listener(toPush(m)));
}

/** A push shown by the system was tapped while the app was in the background. */
export const onPushOpened = (listener: (push: PushMessage) => void): (() => void) =>
  onNotificationOpenedApp(getMessaging(), m => listener(toPush(m)));

/** The system-shown push that started the app, if one did. */
export async function initialPush(): Promise<PushMessage | null> {
  const m = await getInitialNotification(getMessaging());
  return m ? toPush(m) : null;
}
