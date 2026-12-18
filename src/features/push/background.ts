// Pushes while the app is in the background or closed (C39). index.js calls registerPushBackground() before
// registerComponent: Android may start only the JS, without any screen.
import { onBackgroundNotificationPress, setNotificationAccent, showNotification } from '../../services/notifications';
import { onBackgroundPush, type PushMessage } from '../../services/push';
import { channelFor } from './channel';
import { offerTap } from './tapInbox';
import { isReminderId } from '../../services/localReminders';
import { roleThemes, type Role } from '../../theme/roleThemes';

let arrived = false;

/** True once after pushes came in while the app was in the background: PushProvider then refetches. */
export function takeBackgroundArrivals(): boolean {
  const had = arrived;
  arrived = false;
  return had;
}

export async function showPush(push: PushMessage): Promise<void> {
  if (!push.title && !push.body) {
    return; // a silent push: only refreshes
  }
  await showNotification({
    id: push.id,
    title: push.title ?? '',
    body: push.body,
    data: Object.fromEntries(Object.entries(push.data).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)])),
    channel: channelFor(push),
  });
}

export function registerPushBackground(role: Role): void {
  setNotificationAccent(roleThemes[role].light.accent);
  onBackgroundPush(async push => {
    arrived = true;
    if (!push.shownBySystem) {
      await showPush(push);
    }
  });
  onBackgroundNotificationPress(press => offerTap(press, { unique: !isReminderId(press.id) }));
}
