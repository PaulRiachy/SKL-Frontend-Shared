// Blueprint C63 ChatBubble. Chat (#09).
// Prototype (S `chatroom` @1979, `.bub`): at most 80 % wide, radius 16 with a small tail corner at the
// bottom on the sender's side; incoming = surface with a hairline border, outgoing = accent with onAccent
// text, pushed to the end. The time sits under the text inside the bubble. Logical corners, so the tail
// follows RTL. Outgoing status: sending (clock) · sent (check) · failed (alert + "Tap to retry" button).
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../../theme';
import { Icon } from '../../primitives/Icon';
import { Text } from '../../primitives/Text';

export type ChatBubbleStatus = 'sending' | 'sent' | 'failed';

export interface ChatBubbleProps {
  text: string;
  /** Already formatted ("09:12"). */
  time: string;
  isMine: boolean;
  /** Outgoing only. Default sent. */
  status?: ChatBubbleStatus;
  /** Who wrote it, for screen readers on incoming bubbles ("Ms. Khoury"). */
  senderName?: string;
  onRetry?: () => void;
  testID?: string;
}

export function ChatBubble({ text, time, isMine, status = 'sent', senderName, onRetry, testID }: ChatBubbleProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const chat = theme.layout.chat;
  const fg = isMine ? theme.colors.onAccent : theme.colors.text;
  const statusLabel = isMine ? t(`messaging.status.${status}`) : undefined;
  const label = [isMine ? t('messaging.you') : senderName, text, time, statusLabel].filter(Boolean).join(', ');
  const failed = isMine && status === 'failed';
  const bubbleOpacity = isMine && status === 'sending' ? theme.layout.pressedOpacity : undefined;

  return (
    <View style={[styles.wrap, isMine ? styles.end : styles.start, { marginBottom: theme.space[2] }]}>
      <View
        testID={testID}
        accessible
        accessibilityLabel={label}
        style={[
          {
            maxWidth: chat.bubbleMaxWidth,
            paddingVertical: theme.space[2],
            paddingHorizontal: theme.space[3],
            borderRadius: chat.bubbleRadius,
            backgroundColor: isMine ? theme.colors.accent : theme.colors.surface,
            borderColor: theme.colors.border,
            opacity: bubbleOpacity,
          },
          isMine ? null : { borderWidth: theme.layout.hairline },
          isMine ? { borderBottomEndRadius: chat.bubbleTail } : { borderBottomStartRadius: chat.bubbleTail },
        ]}
      >
        <Text variant="body" style={{ color: fg }}>
          {text}
        </Text>
        <View style={[styles.meta, { gap: theme.space[1], marginTop: theme.space[1] }]}>
          <Text variant="caption" tabular style={{ color: isMine ? theme.colors.onAccent : theme.colors.textMuted }}>
            {time}
          </Text>
          {isMine ? (
            <Icon
              name={status === 'sending' ? 'clock' : status === 'failed' ? 'circle-alert' : 'check'}
              size={theme.type.caption.fontSize}
              color="onAccent"
              testID={testID ? `${testID}.${status}` : undefined}
            />
          ) : null}
        </View>
      </View>
      {failed ? (
        <Pressable
          testID={testID ? `${testID}.retry` : undefined}
          accessibilityRole="button"
          accessibilityLabel={t('messaging.retryLabel')}
          onPress={onRetry}
          disabled={!onRetry}
          hitSlop={{ left: theme.space[2], right: theme.space[2] }}
          style={({ pressed }) => [
            styles.retry,
            { gap: theme.space[1], minHeight: theme.layout.minTouch, opacity: pressed ? theme.layout.pressedOpacity : 1 },
          ]}
        >
          <Icon name="rotate-ccw" size={theme.type.caption.fontSize} color="dangerOn" />
          <Text variant="caption" weight={700} color="dangerOn">
            {t('messaging.notSent')}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: '100%' },
  end: { alignItems: 'flex-end' },
  start: { alignItems: 'flex-start' },
  meta: { flexDirection: 'row', alignItems: 'center' },
  retry: { flexDirection: 'row', alignItems: 'center' },
});
