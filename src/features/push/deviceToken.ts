// Sends this phone's push token (C39). A token is unique to one account on the server: when the last sign-out could
// not delete it, the next account gets 403 DEVICE_FORBIDDEN, at login too. Then: a new token and one more try.
import { isAppError } from '../../api/errors';
import { deletePushToken, getPushToken } from '../../services/push';

export async function withFreshToken<T>(token: string, send: (token: string) => Promise<T>): Promise<{ token: string; result: T }> {
  try {
    return { token, result: await send(token) };
  } catch (e) {
    if (!isAppError(e) || e.code !== 'DEVICE_FORBIDDEN') {
      throw e;
    }
  }
  await deletePushToken();
  const fresh = await getPushToken();
  return { token: fresh, result: await send(fresh) };
}
