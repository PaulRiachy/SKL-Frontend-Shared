// #09 Chat (spec-screens #09, prototype S `chatroom` @1979, openChat @2109, sendMsg @2110).
// Contact header (back, initials avatar, name, subject). Messages oldest at the top, newest at the bottom
// (inverted FlatList); older pages load with the `before` cursor when scrolled up. A day line separates
// days (not in the prototype: threads span weeks). The composer is the sticky footer; sends go through
// useChatOutbox (Idempotency-Key per message, retry on failure, rate-limited state after a 429).
// Live with SignalR while open (features/messaging/realtime.tsx): a teacher's message that arrives
// while the thread is open refetches it, which marks it read (spec #26).
// No thread yet (from "Message a teacher"): the first send creates it (#25) and the screen switches to it.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, FlatList, KeyboardAvoidingView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useNavigation, useRoute, type NavigationProp, type ParamListBase, type RouteProp } from '@react-navigation/native';
import type { ChatMessage } from '../../../api/types/messaging';
import { chatHub } from '../../../api/signalr';
import { useAuth } from '../../../auth/AuthProvider';
import { ChatBubble } from '../../../components/domain/ChatBubble';
import { ChatAvatar } from '../../../components/domain/ConversationRow';
import { ErrorState } from '../../../components/feedback/ErrorState';
import { Skeleton } from '../../../components/feedback/Skeleton';
import { ChatComposer } from '../../../components/inputs/ChatComposer';
import { Screen } from '../../../components/layout/Screen';
import { Text } from '../../../components/primitives/Text';
import { useNow } from '../../../hooks/useNow';
import { useStudentScope } from '../../../hooks/useStudentScope';
import { useLanguage } from '../../../i18n/I18nProvider';
import { useTheme } from '../../../theme';
import { beirutDay, formatDay, formatTime, relativeDay } from '../../../utils/dates';
import { threadMessages, useChatOutbox, useMessages, type OutboxItem } from '../api';
import { CHAT_ROUTE, type ChatRouteParams } from '../routes';

type Row =
  | { kind: 'day'; key: string; day: string }
  | { kind: 'message'; key: string; message: ChatMessage }
  | { kind: 'outbox'; key: string; item: OutboxItem };

/** Oldest first with a day row before each new Beirut day, then reversed for the inverted list. */
export function buildRows(messages: ChatMessage[], outbox: OutboxItem[]): Row[] {
  const rows: Row[] = [];
  let lastDay = '';
  const push = (at: string, row: Row) => {
    const day = beirutDay(at);
    if (day !== lastDay) {
      rows.push({ kind: 'day', key: `day-${day}`, day: at });
      lastDay = day;
    }
    rows.push(row);
  };
  messages.forEach(m => push(m.at, { kind: 'message', key: m.id, message: m }));
  outbox.forEach(o => push(o.createdAt, { kind: 'outbox', key: o.localId, item: o }));
  return rows.reverse();
}

export function ChatScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const { language } = useLanguage();
  const now = useNow();
  const { user } = useAuth();
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const route = useRoute<RouteProp<Record<typeof CHAT_ROUTE, ChatRouteParams>, typeof CHAT_ROUTE>>();
  const { contact, studentId } = route.params;
  const scope = useStudentScope();
  // Parents: which child the chat is about (the same teacher can have both).
  const about = scope.childLine && studentId === scope.studentId ? t('messaging.about', { name: scope.firstName }) : undefined;
  const [conversationId, setConversationId] = useState<string | null>(route.params.conversationId);
  const [draft, setDraft] = useState('');
  const thread = useMessages(conversationId);
  const nowRef = useRef(now);
  nowRef.current = now;
  const outbox = useChatOutbox(conversationId, {
    target: { withUserId: contact.userId, studentId },
    me: user ? { userId: user.id, name: user.fullName } : undefined,
    now: () => nowRef.current,
    onStarted: id => {
      setConversationId(id);
      navigation.setParams({ conversationId: id });
    },
  });

  const messages = useMemo(() => threadMessages(thread.data), [thread.data]);
  const rows = useMemo(() => buildRows(messages, outbox.items), [messages, outbox.items]);

  // A message from the other side arrived while open (hub): refetch so the server marks it read.
  const newest = messages[messages.length - 1];
  useEffect(() => {
    if (!conversationId) {
      return undefined;
    }
    const hub = chatHub();
    hub.join(conversationId).catch(() => undefined);
    return () => {
      hub.leave(conversationId).catch(() => undefined);
    };
  }, [conversationId]);

  const seen = useRef<string | undefined>(undefined);
  const { refetch } = thread;
  useEffect(() => {
    if (!newest) {
      return;
    }
    if (seen.current && seen.current !== newest.id && !newest.isMine) {
      refetch().catch(() => undefined);
      AccessibilityInfo.announceForAccessibility(`${newest.from.name}: ${newest.text}`);
    }
    seen.current = newest.id;
  }, [newest, refetch]);

  const failed = outbox.items.filter(o => o.status === 'failed').length;
  const failedBefore = useRef(0);
  useEffect(() => {
    // Only a new failure: retrying one of two lowers the count.
    if (failed > failedBefore.current) {
      AccessibilityInfo.announceForAccessibility(t('messaging.status.failed'));
    }
    failedBefore.current = failed;
  }, [failed, t]);

  const onSend = () => {
    outbox.send(draft);
    setDraft('');
  };

  const dayLabel = (at: string) => {
    const rel = relativeDay(at, now);
    if (rel === 'today' || rel === 'yesterday') {
      return t(`common.${rel}`);
    }
    return formatDay(at, language, 'medium');
  };

  const renderRow = ({ item }: { item: Row }) => {
    if (item.kind === 'day') {
      return (
        <View style={[styles.day, { marginVertical: theme.space[2] }]} accessibilityRole="header">
          <Text variant="caption" weight={700} color="textMuted">
            {dayLabel(item.day)}
          </Text>
        </View>
      );
    }
    if (item.kind === 'message') {
      const m = item.message;
      return (
        <ChatBubble
          testID={`chat.message.${m.id}`}
          text={m.text}
          time={formatTime(m.at)}
          isMine={m.isMine}
          senderName={m.isMine ? undefined : m.from.name}
        />
      );
    }
    const o = item.item;
    return (
      <ChatBubble
        testID={`chat.outbox.${o.localId}`}
        text={o.text}
        time={formatTime(o.createdAt)}
        isMine
        status={o.status}
        onRetry={() => outbox.retry(o.localId)}
      />
    );
  };

  const composer = (
    <ChatComposer value={draft} onChange={setDraft} onSend={onSend} sending={outbox.sending} rateLimited={outbox.rateLimited} />
  );

  const list = (
    <FlatList
      initialNumToRender={10}
      windowSize={7}
      testID="chat.list"
      inverted
      data={rows}
      keyExtractor={r => r.key}
      renderItem={renderRow}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ padding: theme.space.screenPadding }}
      onEndReachedThreshold={0.3}
      onEndReached={() => {
        // After a failure only Try again asks: the footer changes the height, which fires this again.
        if (thread.hasNextPage && !thread.isFetchingNextPage && !thread.isFetchNextPageError) {
          thread.fetchNextPage();
        }
      }}
      ListFooterComponent={
        thread.isFetchingNextPage ? (
          <Skeleton variant="list" count={1} testID="chat.older" />
        ) : thread.isFetchNextPageError ? (
          <ErrorState compact error={thread.error} onRetry={() => thread.fetchNextPage()} testID="chat.olderError" />
        ) : undefined
      }
    />
  );

  return (
    <KeyboardAvoidingView style={styles.grow} behavior="padding">
      <Screen
        testID="chat"
        header={{
          title: contact.name,
          subtitle: [contact.detail, about].filter(Boolean).join(' · '),
          leading: 'back',
          avatar: <ChatAvatar name={contact.name} subjectCode={contact.subjectCode} size={theme.layout.chat.headerAvatar} onAccent />,
        }}
        query={conversationId ? { ...thread, isError: thread.isError && !thread.isFetchNextPageError } : undefined}
        skeleton={{ variant: 'list', count: 4 }}
        scroll={false}
        footer={composer}
      >
        {/* A new thread, or an existing one with no messages yet (prototype P `thread` @2706): the hint. */}
        {rows.length ? (
          list
        ) : (
          <View style={[styles.hint, { padding: theme.space.screenPadding }]}>
            <Text testID="chat.newThreadHint" variant="bodySmall" color="textMuted" align="center">
              {t('messaging.newThreadHint', { name: contact.name })}
            </Text>
          </View>
        )}
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1 },
  day: { alignItems: 'center' },
  hint: { flex: 1, justifyContent: 'center' },
});
