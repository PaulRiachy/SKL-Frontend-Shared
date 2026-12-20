// §6f messaging hooks (spec-messaging.md #24–#27, spec-screens #08/#09, ADR-028).
// - useConversations: #08 list + canStart. Parents pass the active child (C24); students pass nothing.
// - useMessages: #09 thread, cursor-paged with `before` (newest page first). The first page marks the
//   thread read on the server, so badges and the list are refetched when it arrives. Always refetched on
//   open (refetchOnMount 'always'), or a reply that came in while the thread was closed stayed unread.
// - useChatOutbox: sends with one Idempotency-Key per message (kept for a retry, so a retry never doubles),
//   shows "sending"/"failed" bubbles, starts the thread on the first send to a new contact (#25), and
//   holds a rate-limited state for a minute after a 429.
// - appendToThread: the SignalR ReceiveMessage path (features/messaging/realtime.tsx) and a confirmed send.
import { useInfiniteQuery, useMutation, useQuery, useQueryClient, type InfiniteData, type QueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../../api/client';
import { endpoints } from '../../api/endpoints';
import { isAppError } from '../../api/errors';
import { newIdempotencyKey } from '../../api/idempotency';
import { qk } from '../../api/queryKeys';
import type { ChatMessage, ConversationsPage, MessagesPage, SendMessageResponse } from '../../api/types/messaging';

export type Thread = InfiniteData<MessagesPage, string | undefined>;

/** Back off this long after a 429 (spec #27: 30 per minute). */
export const RATE_LIMIT_COOLDOWN_MS = 60_000;

/**
 * The backend answers a page newest first (checked live, C51); the screen and the cache keep a page oldest first.
 * Sorting by time (id as the tie-break) works for both orders and drops a repeated message.
 */
export function oldestFirst(items: ChatMessage[]): ChatMessage[] {
  const unique = [...new Map(items.map(m => [m.id, m])).values()];
  return unique.sort((a, b) => Date.parse(a.at) - Date.parse(b.at) || a.id.localeCompare(b.id));
}

/** #08 conversations. */
export function useConversations(studentId?: string | null, opts: { enabled?: boolean } = {}) {
  return useQuery<ConversationsPage>({
    queryKey: qk.messaging.conversations(studentId ?? undefined),
    queryFn: ({ signal }) => api.call(endpoints.messaging.conversations, { query: { studentId: studentId ?? undefined }, signal }),
    enabled: opts.enabled ?? true,
  });
}

function refreshAfterRead(client: QueryClient): void {
  client.invalidateQueries({ queryKey: qk.messaging.conversationsAll() }).catch(() => undefined);
  client.invalidateQueries({ queryKey: qk.config.badgesAll() }).catch(() => undefined);
}

/** #09 one thread. `conversationId` null = a new thread that has no messages yet. */
export function useMessages(conversationId: string | null | undefined) {
  const client = useQueryClient();
  return useInfiniteQuery({
    queryKey: qk.messaging.messages(conversationId ?? ''),
    queryFn: async ({ pageParam, signal }) => {
      const page = await api.call(endpoints.messaging.messages, {
        path: { id: conversationId ?? '' },
        query: { before: pageParam },
        signal,
      });
      if (!pageParam) {
        refreshAfterRead(client);
      }
      return { ...page, items: oldestFirst(page.items) };
    },
    initialPageParam: undefined as string | undefined,
    getNextPageParam: last => last.nextBefore ?? undefined,
    enabled: !!conversationId,
    // Opening the thread is what marks it read (spec #26), so every open must reach the server, even
    // when the cache looks fresh (a hub message appended while the thread was closed, staleTime 30 s).
    refetchOnMount: 'always',
  });
}

/** Every loaded message, oldest first (page 0 is the newest page). */
export function threadMessages(data: { pages: MessagesPage[] } | undefined): ChatMessage[] {
  if (!data) {
    return [];
  }
  return [...data.pages].reverse().flatMap(p => p.items);
}

/** Adds a message to a loaded thread (no-op when the thread is not cached or already has it). */
export function appendToThread(client: QueryClient, conversationId: string, message: ChatMessage): boolean {
  let added = false;
  client.setQueryData<Thread>(qk.messaging.messages(conversationId), old => {
    if (!old || old.pages.length === 0 || old.pages.some(p => p.items.some(m => m.id === message.id))) {
      return old;
    }
    added = true;
    const [first, ...rest] = old.pages;
    return { ...old, pages: [{ ...first, items: [...first.items, message] }, ...rest] };
  });
  return added;
}

export type OutboxStatus = 'sending' | 'failed';

export interface OutboxItem {
  localId: string;
  text: string;
  /** The same key for every attempt of this message. */
  idempotencyKey: string;
  status: OutboxStatus;
  /** For the bubble time while it is not confirmed. */
  createdAt: string;
  error?: unknown;
}

/** The person a new thread is started with (from #08 canStart). */
export interface NewThreadTarget {
  withUserId: string;
  /** Parents and teachers. */
  studentId?: string;
}

interface SendVars {
  item: OutboxItem;
  conversationId: string | null;
}

interface SendResult {
  conversationId: string;
  sent: SendMessageResponse | null;
}

/**
 * The composer's send pipeline. `conversationId` null + `target` = the first send starts the thread;
 * `onStarted(id)` then switches the screen to it.
 */
export function useChatOutbox(
  conversationId: string | null,
  opts: { target?: NewThreadTarget; me?: { userId: string; name: string }; onStarted?: (conversationId: string) => void; now?: () => Date } = {},
) {
  const client = useQueryClient();
  const [items, setItems] = useState<OutboxItem[]>([]);
  const [rateLimitedUntil, setRateLimitedUntil] = useState<number | null>(null);
  const seq = useRef(0);
  const optsRef = useRef(opts);
  optsRef.current = opts;

  useEffect(() => {
    if (rateLimitedUntil === null) {
      return undefined;
    }
    const t = setTimeout(() => setRateLimitedUntil(null), Math.max(0, rateLimitedUntil - Date.now()));
    return () => clearTimeout(t);
  }, [rateLimitedUntil]);

  const mutation = useMutation<SendResult, unknown, SendVars>({
    mutationFn: async ({ item, conversationId: id }) => {
      if (!id) {
        const target = optsRef.current.target;
        const res = await api.call(endpoints.messaging.startConversation, {
          body: { withUserId: target?.withUserId ?? '', studentId: target?.studentId, text: item.text },
        });
        return { conversationId: res.conversationId, sent: null };
      }
      const sent = await api.call(endpoints.messaging.send, {
        path: { id },
        body: { text: item.text },
        idempotencyKey: item.idempotencyKey,
      });
      return { conversationId: id, sent };
    },
    onSuccess: ({ conversationId: id, sent }, { item, conversationId: before }) => {
      setItems(list => list.filter(x => x.localId !== item.localId));
      if (sent) {
        const me = optsRef.current.me ?? { userId: '', name: '' };
        appendToThread(client, id, { id: sent.id, from: me, isMine: true, text: item.text, at: sent.at });
      }
      if (!before) {
        optsRef.current.onStarted?.(id);
      }
      client.invalidateQueries({ queryKey: qk.messaging.conversationsAll() }).catch(() => undefined);
    },
    onError: (error, { item }) => {
      if (isAppError(error) && error.kind === 'http' && error.status === 429) {
        setRateLimitedUntil(Date.now() + RATE_LIMIT_COOLDOWN_MS);
      }
      setItems(list => list.map(x => (x.localId === item.localId ? { ...x, status: 'failed', error } : x)));
    },
  });
  const { mutate } = mutation;

  const send = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) {
        return;
      }
      seq.current += 1;
      const item: OutboxItem = {
        localId: `local-${seq.current}`,
        text: trimmed,
        idempotencyKey: newIdempotencyKey(),
        status: 'sending',
        createdAt: (optsRef.current.now?.() ?? new Date()).toISOString(),
      };
      setItems(list => [...list, item]);
      mutate({ item, conversationId });
    },
    [conversationId, mutate],
  );

  const retry = useCallback(
    (localId: string) => {
      const item = items.find(x => x.localId === localId);
      if (!item) {
        return;
      }
      const again: OutboxItem = { ...item, status: 'sending', error: undefined };
      setItems(list => list.map(x => (x.localId === localId ? again : x)));
      mutate({ item: again, conversationId });
    },
    [conversationId, items, mutate],
  );

  const discard = useCallback((localId: string) => {
    setItems(list => list.filter(x => x.localId !== localId));
  }, []);

  const sending = useMemo(() => items.some(x => x.status === 'sending'), [items]);
  return { items, send, retry, discard, sending, rateLimited: rateLimitedUntil !== null };
}
