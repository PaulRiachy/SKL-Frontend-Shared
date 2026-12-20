// Hub events → query cache (ARCHITECTURE §5: "SignalR BadgesChanged invalidates badges"; ADR-028).
// Mounted once inside the signed-in navigator (createRoleDrawer), so it starts after sign-in and stops
// on logout (plus the stopChatHub logout cleanup in AppRoot).
// - ReceiveMessage → append to the open thread's cache (or refetch it), refetch the conversations list.
// - ConversationRead → refetch the conversations list (unread counts).
// - BadgesChanged → refetch badges (every studentId).
// - Reconnected → refetch messaging and badges (events may have been missed).
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../auth/AuthProvider';
import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { qk } from '../../api/queryKeys';
import { chatHub } from '../../api/signalr';
import { appendToThread } from './api';

export function useChatRealtime(enabled = true, myUserId?: string | null): void {
  const client = useQueryClient();
  const meRef = useRef(myUserId);
  meRef.current = myUserId;
  useEffect(() => {
    if (!enabled) {
      return undefined;
    }
    const hub = chatHub();
    const refetchList = () => client.invalidateQueries({ queryKey: qk.messaging.conversationsAll() }).catch(() => undefined);
    const offs = [
      hub.on('ReceiveMessage', ({ conversationId, id, from, text, at }) => {
        // No-op when the thread isn't loaded (it fetches on open) or already has it (our own send).
        // The payload has no `isMine`: compare the sender with our user id (API-DRIFT §9).
        appendToThread(client, conversationId, { id, from, text, at, isMine: !!meRef.current && from.userId === meRef.current });
        refetchList();
      }),
      hub.on('ConversationRead', () => {
        refetchList();
      }),
      hub.on('BadgesChanged', () => {
        client.invalidateQueries({ queryKey: qk.config.badgesAll() }).catch(() => undefined);
        client.invalidateQueries({ queryKey: qk.notifications.all }).catch(() => undefined);
      }),
      hub.onReconnected(() => {
        client.invalidateQueries({ queryKey: qk.messaging.all }).catch(() => undefined);
        client.invalidateQueries({ queryKey: qk.config.badgesAll() }).catch(() => undefined);
      }),
    ];
    // Back from the background: the socket may have dropped silently, so refetch what was missed.
    const appState = AppState.addEventListener('change', state => {
      if (state === 'active') {
        hub.start().catch(() => undefined);
        client.invalidateQueries({ queryKey: qk.messaging.all }).catch(() => undefined);
        client.invalidateQueries({ queryKey: qk.config.badgesAll() }).catch(() => undefined);
      }
    });
    hub.start().catch(() => undefined);
    return () => {
      appState.remove();
      offs.forEach(off => off());
      hub.stop().catch(() => undefined);
    };
  }, [client, enabled]);
}

/** Renders nothing: keeps the hub connected while the signed-in tree is mounted. */
export function ChatRealtime(): null {
  const { user } = useAuth();
  useChatRealtime(true, user?.id);
  return null;
}
