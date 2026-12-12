// Mock SignalR hub (/hubs/chat, API-LAYER §4, ADR-028). Handlers `emitTo(userIds, event, payload)`;
// `api/signalr.ts` connects a listener for the signed-in user in mock mode. Plain TS, no npm imports
// (the Postman export loads the handlers in Node).
import type { ChatHubEventName, ChatHubEvents } from '../api/types/messaging';

export type MockHubListener = <E extends ChatHubEventName>(event: E, payload: ChatHubEvents[E]) => void;

interface Connection {
  /** Resolved at emit time, so a token refresh or a logout is honoured. */
  userId: () => string | null;
  listener: MockHubListener;
}

const connections = new Set<Connection>();
const timers = new Set<ReturnType<typeof setTimeout>>();
let replyDelayMs: number | null = 2000;

export const mockHub = {
  connect(userId: () => string | null, listener: MockHubListener): () => void {
    const c: Connection = { userId, listener };
    connections.add(c);
    return () => {
      connections.delete(c);
    };
  },

  emitTo<E extends ChatHubEventName>(userIds: readonly string[], event: E, payload: ChatHubEvents[E]): void {
    for (const c of [...connections]) {
      const id = c.userId();
      if (id && userIds.includes(id)) {
        c.listener(event, payload);
      }
    }
  },

  /** Runs `fn` after the fake-reply delay (null = replies are off). */
  later(fn: () => void): void {
    if (replyDelayMs === null) {
      return;
    }
    const t = setTimeout(() => {
      timers.delete(t);
      fn();
    }, replyDelayMs);
    timers.add(t);
  },

  connectionCount(): number {
    return connections.size;
  },
};

/** Tests: shorter delay, or null to switch fake replies off. */
export function setMockReplyDelay(ms: number | null): void {
  replyDelayMs = ms;
}

/** Cancels pending fake replies and drops listeners (Jest afterEach, resetDb in Detox). */
export function resetMockRealtime(): void {
  timers.forEach(clearTimeout);
  timers.clear();
  connections.clear();
  replyDelayMs = 2000;
}

/** Cancels pending fake replies only (keeps the app's connection: Detox resetDb). */
export function cancelMockReplies(): void {
  timers.forEach(clearTimeout);
  timers.clear();
}
