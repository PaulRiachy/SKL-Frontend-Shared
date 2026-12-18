import { routeForTarget } from '../../navigation/linking';
import { isNotificationChannel, type NotificationChannel } from '../../services/notifications';
import type { PushMessage } from '../../services/push';
import { parsePush } from './payload';

/** The channel the backend names, else by target. */
export function channelFor(push: PushMessage): NotificationChannel {
  if (isNotificationChannel(push.channel)) {
    return push.channel;
  }
  return routeForTarget(parsePush(push.data).target)?.name === 'messages' ? 'messages' : 'general';
}
