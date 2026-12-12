// #08 Messages (spec-screens #08, prototype S `chats` @1974; P `chat` @2691 and T `inbox` @1825 in C24/C29).
// The caller's threads in one card, newest activity first (ConversationRow), unread counts as pills.
// The header + opens "Message a teacher": the class teachers with no thread yet (canStart, spec #24).
// Picking one opens the chat with no thread; the first send creates it (#25). Teachers only in v1: the
// prototype's class group and classmate threads are not built.
// Parents: the active child's threads (the child switcher lands with C24; until then studentId is unset).
import React, { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useNavigation, type NavigationProp, type ParamListBase } from '@react-navigation/native';
import type { ConversationSummary, StartableContact } from '../../../api/types/messaging';
import { ChatAvatar, ConversationRow } from '../../../components/domain/ConversationRow';
import { Card } from '../../../components/primitives/Card';
import { Text } from '../../../components/primitives/Text';
import { Screen } from '../../../components/layout/Screen';
import { BottomSheet } from '../../../components/overlays/BottomSheet';
import { useNow } from '../../../hooks/useNow';
import { useTheme } from '../../../theme';
import { useConversations } from '../api';
import { CHAT_ROUTE, type ChatRouteParams } from '../routes';

export function MessagesScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const now = useNow();
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const query = useConversations();
  const [picking, setPicking] = useState(false);
  const canStart = query.data?.canStart ?? [];

  const openThread = useCallback(
    (c: ConversationSummary) => {
      const params: ChatRouteParams = {
        conversationId: c.conversationId,
        contact: { userId: c.with.userId, name: c.with.name, detail: c.with.detail, subjectCode: c.with.subjectCode },
        studentId: c.about?.studentId,
      };
      navigation.navigate(CHAT_ROUTE, params);
    },
    [navigation],
  );

  const startWith = (s: StartableContact) => {
    setPicking(false);
    const params: ChatRouteParams = {
      conversationId: null,
      contact: { userId: s.userId, name: s.name, detail: s.subject, subjectCode: s.subjectCode },
    };
    navigation.navigate(CHAT_ROUTE, params);
  };

  return (
    <>
    <Screen
      testID="messages"
      header={{
        title: t('messaging.title'),
        actions: [
          {
            icon: 'plus',
            onPress: () => setPicking(true),
            disabled: !query.data,
            accessibilityLabel: t('messaging.newMessage'),
            testID: 'messages.new',
          },
        ],
      }}
      query={query}
      isEmpty={d => d.items.length === 0}
      empty={{
        icon: 'message-circle',
        title: t('messaging.emptyTitle'),
        message: t('messaging.emptyBody'),
        actionLabel: canStart.length ? t('messaging.startCta') : undefined,
        onAction: canStart.length ? () => setPicking(true) : undefined,
      }}
      skeleton={{ variant: 'list', count: 4 }}
    >
      {d => (
        <Card testID="messages.list" style={{ paddingVertical: theme.space[1] }}>
          {d.items.map((c, i) => (
            <ConversationRow key={c.conversationId} conversation={c} now={now} onPress={openThread} divider={i < d.items.length - 1} />
          ))}
        </Card>
      )}
    </Screen>
    <StartSheet visible={picking} contacts={canStart} onClose={() => setPicking(false)} onPick={startWith} />
    </>
  );
}

interface StartSheetProps {
  visible: boolean;
  contacts: StartableContact[];
  onClose: () => void;
  onPick: (contact: StartableContact) => void;
}

/** "Message a teacher": the class teachers with no thread yet. */
function StartSheet({ visible, contacts, onClose, onPick }: StartSheetProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  return (
    <BottomSheet visible={visible} onClose={onClose} title={t('messaging.newMessageTitle')} testID="messages.startSheet">
      <Text variant="bodySmall" color="textMuted" style={{ marginBottom: theme.space[2] }}>
        {contacts.length ? t('messaging.newMessageBody') : t('messaging.noContacts')}
      </Text>
      {contacts.map((c, i) => (
        <Pressable
          key={c.userId}
          testID={`messages.startSheet.${c.userId}`}
          accessibilityRole="button"
          accessibilityLabel={`${c.name}, ${c.subject}`}
          onPress={() => onPick(c)}
          style={({ pressed }) => [
            styles.contact,
            {
              gap: theme.space[3],
              paddingVertical: theme.space[3],
              minHeight: theme.layout.listRowMinHeight,
              borderBottomWidth: i < contacts.length - 1 ? theme.layout.hairline : 0,
              borderBottomColor: theme.colors.border,
              opacity: pressed ? theme.layout.pressedOpacity : 1,
            },
          ]}
        >
          <ChatAvatar name={c.name} subjectCode={c.subjectCode} size={theme.layout.chat.headerAvatar} />
          <View style={styles.grow}>
            <Text variant="body" weight={700}>
              {c.name}
            </Text>
            <Text variant="bodySmall" color="textMuted">
              {c.subject}
            </Text>
          </View>
        </Pressable>
      ))}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  contact: { flexDirection: 'row', alignItems: 'center' },
  grow: { flex: 1 },
});
