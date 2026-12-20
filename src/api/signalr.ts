// SignalR hub /hubs/chat (spec §6f, ARCHITECTURE §5, ADR-028): ReceiveMessage, ConversationRead,
// BadgesChanged. One ChatHub per app: the real @microsoft/signalr client when messaging is live
// (API_MODE live, or hybrid with every messaging entry `live`), otherwise the mock hub from mocks/realtime.ts.
// The client joins each open thread with JoinConversation (API-DRIFT §9); joins are re-sent after a reconnect.
// Listeners survive start/stop and reconnects; `onReconnected` lets callers catch up (refetch).
// SignalR assigns `url.pathname`, which React Native's URL does not allow: the polyfill replaces it.
import 'react-native-url-polyfill/auto';
import { HubConnectionBuilder, HubConnectionState, LogLevel, type HubConnection } from '@microsoft/signalr';
import { userIdOfAccessToken } from '../mocks/auth';
import { mockHub } from '../mocks/realtime';
import { apiBaseUrl, apiMode } from '../utils/env';
import { endpoints } from './endpoints';
import { getAccessToken } from './session';
import type { ChatHubEventName, ChatHubEvents } from './types/messaging';

export const CHAT_HUB_PATH = '/hubs/chat';

/** The hub sits at the host root: the gateway serves `/hubs/chat` without `/api`. A base ending in `/api` (direct API URL, RELEASE-ROADMAP Step 1) is trimmed. */
export function chatHubUrl(base: string = apiBaseUrl()): string {
  return `${base.replace(/\/api\/?$/, '')}${CHAT_HUB_PATH}`;
}
const EVENTS: readonly ChatHubEventName[] = ['ReceiveMessage', 'ConversationRead', 'BadgesChanged'];

type Listener<E extends ChatHubEventName> = (payload: ChatHubEvents[E]) => void;

export interface ChatHub {
  readonly kind: 'live' | 'mock';
  start(): Promise<void>;
  stop(): Promise<void>;
  on<E extends ChatHubEventName>(event: E, fn: Listener<E>): () => void;
  /** Join a thread's group so its events arrive (server hub `JoinConversation`); kept across reconnects. */
  join(conversationId: string): Promise<void>;
  leave(conversationId: string): Promise<void>;
  /** After the connection came back (live) — refetch what may have been missed. */
  onReconnected(fn: () => void): () => void;
}

/** Shared listener bookkeeping for both transports. */
class Listeners {
  private readonly map = new Map<ChatHubEventName, Set<(p: unknown) => void>>();
  private readonly reconnected = new Set<() => void>();

  on<E extends ChatHubEventName>(event: E, fn: Listener<E>): () => void {
    const set = this.map.get(event) ?? new Set();
    const wrapped = fn as (p: unknown) => void;
    set.add(wrapped);
    this.map.set(event, set);
    return () => {
      set.delete(wrapped);
    };
  }

  onReconnected(fn: () => void): () => void {
    this.reconnected.add(fn);
    return () => {
      this.reconnected.delete(fn);
    };
  }

  dispatch(event: ChatHubEventName, payload: unknown): void {
    this.map.get(event)?.forEach(fn => fn(payload));
  }

  fireReconnected(): void {
    this.reconnected.forEach(fn => fn());
  }
}

class LiveChatHub extends Listeners implements ChatHub {
  readonly kind = 'live' as const;
  private conn: HubConnection | null = null;
  private readonly joined = new Set<string>();

  private async invokeJoin(method: 'JoinConversation' | 'LeaveConversation', id: string): Promise<void> {
    if (this.conn?.state === HubConnectionState.Connected) {
      await this.conn.invoke(method, id).catch(() => undefined);
    }
  }

  async join(id: string): Promise<void> {
    this.joined.add(id);
    await this.invokeJoin('JoinConversation', id);
  }

  async leave(id: string): Promise<void> {
    this.joined.delete(id);
    await this.invokeJoin('LeaveConversation', id);
  }

  async start(): Promise<void> {
    if (!this.conn) {
      const conn = new HubConnectionBuilder()
        .withUrl(chatHubUrl(), { accessTokenFactory: () => getAccessToken() ?? '' })
        .withAutomaticReconnect()
        .configureLogging(LogLevel.Warning)
        .build();
      for (const event of EVENTS) {
        conn.on(event, (payload: unknown) => this.dispatch(event, payload ?? {}));
      }
      conn.onreconnected(async () => {
        await Promise.all([...this.joined].map(id => this.invokeJoin('JoinConversation', id)));
        this.fireReconnected();
      });
      this.conn = conn;
    }
    if (this.conn.state === HubConnectionState.Disconnected) {
      await this.conn.start();
      await Promise.all([...this.joined].map(id => this.invokeJoin('JoinConversation', id)));
    }
  }

  async stop(): Promise<void> {
    const conn = this.conn;
    this.conn = null;
    await conn?.stop();
  }
}

class MockChatHub extends Listeners implements ChatHub {
  readonly kind = 'mock' as const;
  private disconnect: (() => void) | null = null;

  async start(): Promise<void> {
    if (!this.disconnect) {
      this.disconnect = mockHub.connect(
        () => userIdOfAccessToken(getAccessToken()),
        (event, payload) => this.dispatch(event, payload),
      );
    }
  }

  async join(): Promise<void> {}

  async leave(): Promise<void> {}

  async stop(): Promise<void> {
    this.disconnect?.();
    this.disconnect = null;
  }
}

function messagingIsLive(): boolean {
  const mode = apiMode();
  return mode === 'live' || (mode === 'hybrid' && Object.values(endpoints.messaging).every(e => e.live));
}

let hub: ChatHub | null = null;

/** The app's hub (created on first use; the transport follows API_MODE). */
export function chatHub(): ChatHub {
  hub ??= messagingIsLive() ? new LiveChatHub() : new MockChatHub();
  return hub;
}

/** Logout cleanup and tests: stop and forget the hub (listeners included). */
export async function stopChatHub(): Promise<void> {
  const h = hub;
  hub = null;
  await h?.stop().catch(() => undefined);
}
