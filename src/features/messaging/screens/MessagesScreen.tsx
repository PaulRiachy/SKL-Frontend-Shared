// #08 Messages (spec-screens #08, prototype S `chats` @1974; P `chat` @2691 and T `inbox` @1825 in C24/C29).
// The caller's threads in one card, newest activity first (ConversationRow), unread counts as pills.
// The header + opens "Message a teacher": the class teachers with no thread yet (canStart, spec #24).
// Picking one opens the chat with no thread; the first send creates it (#25). Teachers only in v1: the
// prototype's class group and classmate threads are not built.
// Parents (C24): the active child's threads and teachers, and every chat carries that child. The `teacherUserId`
// param ("Message teacher" on a homework) goes straight to that teacher's chat.
import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useNavigation, useRoute, type NavigationProp, type ParamListBase, type RouteProp } from '@react-navigation/native';
import type { ConversationSummary, StartableContact } from '../../../api/types/messaging';
import { ChatAvatar, ConversationRow } from '../../../components/domain/ConversationRow';
import { Card } from '../../../components/primitives/Card';
import { Text } from '../../../components/primitives/Text';
import { Screen } from '../../../components/layout/Screen';
import { BottomSheet } from '../../../components/overlays/BottomSheet';
import { useToast } from '../../../components/overlays/Toast';
import { useNow } from '../../../hooks/useNow';
import { useCopyContext, useRole } from '../../../hooks/useRole';
import { useStudentScope, withChildName } from '../../../hooks/useStudentScope';
import { useTheme } from '../../../theme';
import { useConversations } from '../api';
import { CHAT_ROUTE, type ChatRouteParams, type MessagesRouteParams } from '../routes';

export function MessagesScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const toast = useToast();
  const now = useNow();
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const route = useRoute<RouteProp<{ messages: MessagesRouteParams | undefined }, 'messages'>>();
  const scope = useStudentScope();
  const copy = { ...useCopyContext(), name: scope.firstName ?? '' };
  // Only a parent's threads are about a child; a student's server-side list is their own.
  const childId = useRole() === 'parent' ? scope.studentId : undefined;
  const query = useConversations(childId);
  const [picking, setPicking] = useState(false);
  const data = query.data;
  const canStart = data?.canStart ?? [];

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

  const startWith = useCallback(
    (s: StartableContact) => {
      setPicking(false);
      const params: ChatRouteParams = {
        conversationId: null,
        contact: { userId: s.userId, name: s.name, detail: s.subject, subjectCode: s.subjectCode },
        studentId: childId,
      };
      navigation.navigate(CHAT_ROUTE, params);
    },
    [navigation, childId],
  );

  const asked = route.params?.teacherUserId;
  useEffect(() => {
    if (!asked || !data) {
      return;
    }
    // Cleared first, so the same teacher can be asked for again and Back doesn't reopen the chat.
    navigation.setParams({ teacherUserId: undefined });
    const thread = data.items.find(c => c.with.userId === asked);
    const contact = data.canStart.find(c => c.userId === asked);
    if (thread) {
      openThread(thread);
    } else if (contact) {
      startWith(contact);
    } else {
      // On an older page of the list, or no longer one of the child's teachers: say so, the list stays.
      toast.show({ message: t('messaging.teacherNotFound') });
    }
  }, [asked, data, navigation, openThread, startWith, toast, t]);

  return (
    <>
    <Screen
      testID="messages"
      header={{
        title: t('messaging.title'),
        subtitle: withChildName(scope),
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
        message: t('messaging.emptyBody', copy),
        actionLabel: canStart.length ? t('messaging.startCta', copy) : undefined,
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
  const copy = { ...useCopyContext(), name: useStudentScope().firstName ?? '' };
  return (
    <BottomSheet visible={visible} onClose={onClose} title={t('messaging.newMessageTitle', copy)} testID="messages.startSheet">
      <Text variant="bodySmall" color="textMuted" style={{ marginBottom: theme.space[2] }}>
        {contacts.length ? t('messaging.newMessageBody', copy) : t('messaging.noContacts', copy)}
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
