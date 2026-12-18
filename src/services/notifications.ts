// Notifications on the phone (C39, ADR-053): the only file that imports react-native-notify-kit, the maintained
// fork of notifee. Shows foreground and data-only pushes, and schedules the local reminders.
import notifee, {
  AlarmType,
  AndroidImportance,
  AuthorizationStatus,
  EventType,
  TriggerType,
  type Notification,
} from 'react-native-notify-kit';
import { i18n } from '../i18n';

/** `general` is also the default channel of the pushes Android shows itself (each app's firebase.json). */
export type NotificationChannel = 'general' | 'messages' | 'reminders';
const CHANNELS: readonly NotificationChannel[] = ['general', 'messages', 'reminders'];

export const isNotificationChannel = (id: unknown): id is NotificationChannel =>
  (CHANNELS as readonly unknown[]).includes(id);

/** Native name (res/drawable/ic_notification.xml of each app). */
const SMALL_ICON = 'ic_notification';

// Hex only: the library rejects resource names. Pushes Android shows itself take theirs from firebase.json.
let accent: string | undefined;
export function setNotificationAccent(hex: string): void {
  accent = hex;
}

export interface LocalNotification {
  /** The same id replaces the notification. */
  id: string;
  title: string;
  body?: string;
  /** Handed back on a tap; same shape as a push payload (features/push/payload.ts). */
  data?: Record<string, string>;
  channel: NotificationChannel;
}

export interface NotificationPress {
  id: string;
  data: Record<string, unknown>;
}

/** Creates the channels, or renames them after a language change. */
export async function ensureChannels(): Promise<void> {
  await Promise.all(
    CHANNELS.map(id =>
      notifee.createChannel({ id, name: i18n.t(`push.channel.${id}`), importance: AndroidImportance.HIGH }),
    ),
  );
}

/** Android 13+ asks once; later calls answer from the saved choice. */
export async function requestNotificationPermission(): Promise<boolean> {
  const settings = await notifee.requestPermission();
  return settings.authorizationStatus >= AuthorizationStatus.AUTHORIZED;
}

const toNative = (n: LocalNotification): Notification => ({
  id: n.id,
  title: n.title,
  body: n.body,
  data: n.data,
  android: { channelId: n.channel, smallIcon: SMALL_ICON, color: accent, pressAction: { id: 'default' } },
});

export async function showNotification(n: LocalNotification): Promise<void> {
  await ensureChannels();
  await notifee.displayNotification(toNative(n));
}

/** `at`: epoch ms on the device clock, in the future. Inexact (no exact-alarm permission), survives a reboot. */
export async function scheduleNotification(n: LocalNotification, at: number): Promise<void> {
  await ensureChannels();
  await notifee.createTriggerNotification(toNative(n), {
    type: TriggerType.TIMESTAMP,
    timestamp: at,
    alarmManager: { type: AlarmType.SET_AND_ALLOW_WHILE_IDLE },
  });
}

/** Everything shown or scheduled by this app: it belongs to the user who signs out. */
export async function cancelAllNotifications(): Promise<void> {
  await notifee.cancelAllNotifications();
}

const toPress = (n: Notification | undefined): NotificationPress | null =>
  n?.id ? { id: n.id, data: n.data ?? {} } : null;

export function onNotificationPress(listener: (press: NotificationPress) => void): () => void {
  return notifee.onForegroundEvent(({ type, detail }) => {
    const press = type === EventType.PRESS ? toPress(detail.notification) : null;
    if (press) {
      listener(press);
    }
  });
}

/** Register once, before the first render (index.js). */
export function onBackgroundNotificationPress(listener: (press: NotificationPress) => void): void {
  notifee.onBackgroundEvent(async ({ type, detail }) => {
    const press = type === EventType.PRESS ? toPress(detail.notification) : null;
    if (press) {
      listener(press);
    }
  });
}

/** The notification that started the app, if one did. */
export async function initialNotificationPress(): Promise<NotificationPress | null> {
  return toPress((await notifee.getInitialNotification())?.notification);
}
