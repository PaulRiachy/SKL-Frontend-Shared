// What a push asks the app to open (C39). The backend's real payload (API-DRIFT §9, C51) is flat strings:
// `category`, `screen`, `locale` plus ids (`homeworkId`, `conversationId`, …); `studentId` only for some screens.
// The nested shapes below stay accepted. FCM data values are always strings. Never throws.
//   { screen: 'Homework', homeworkId: 'hw-1', studentId: '…' }      loose params
//   { screen: 'Homework', params: '{"homeworkId":"hw-1"}' }
//   { target: '{"screen":"Homework","params":{…}}', notificationId: '…' }
import type { NotificationTarget } from '../../api/types/notifications';

export interface ParsedPush {
  /** Null: nothing usable, the tap opens Notifications. */
  target: NotificationTarget | null;
  /** Parents: the child it is about. */
  studentId: string | null;
  /** Row of GET /notifications: marked read on a tap. */
  notificationId: string | null;
}

/** Keys of the payload itself. Anything else next to `screen` is a param. */
const RESERVED: ReadonlySet<string> = new Set([
  'screen', 'target', 'params', 'studentId', 'notificationId', 'title', 'body', 'text', 'category', 'locale',
]);

function asObject(v: unknown): Record<string, unknown> | null {
  let value = v;
  if (typeof value === 'string') {
    try {
      value = JSON.parse(value);
    } catch {
      return null;
    }
  }
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}

const str = (v: unknown): string | null => (typeof v === 'string' && v ? v : null);

function stringParams(source: Record<string, unknown>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(source)
      .filter(([, v]) => ['string', 'number', 'boolean'].includes(typeof v))
      .map(([k, v]) => [k, String(v)]),
  );
}

export function parsePush(data: unknown): ParsedPush {
  const root = asObject(data) ?? {};
  const nested = asObject(root.target);
  const screen = str(nested?.screen) ?? str(root.screen);
  const explicit = asObject(nested ? nested.params : root.params);
  const loose = nested ? {} : Object.fromEntries(Object.entries(root).filter(([k]) => !RESERVED.has(k)));
  const params = stringParams(explicit ?? loose);
  return {
    target: screen ? { screen, params: Object.keys(params).length > 0 ? params : null } : null,
    studentId: str(root.studentId) ?? params.studentId ?? null,
    notificationId: str(root.notificationId),
  };
}
