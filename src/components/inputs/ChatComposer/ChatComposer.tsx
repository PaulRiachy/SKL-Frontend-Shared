// Blueprint C20 ChatComposer. Chat (#09).
// Prototype (S `chatroom` `.chatbar`): a rounded surface bar with a hairline border, the input
// ("Message…") and a 40 accent send button with a paper plane (mirrored in RTL, Blueprint 2.6).
// The input grows to about five lines. Send is disabled when empty, while rate limited, or disabled.
// Rate limited (429): a warning line above the bar until the cooldown ends. The counter shows near the
// 2000-character limit. The Idempotency-Key lives in the send pipeline (useChatOutbox), not here.
import React from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { MESSAGE_MAX_LENGTH } from '../../../api/types/messaging';
import { isoLTR } from '../../../i18n/isoLTR';
import { useTheme } from '../../../theme';
import { Icon } from '../../primitives/Icon';
import { Text } from '../../primitives/Text';

/** Show the counter from 90 % of the limit. */
const COUNTER_FROM = 0.9;
const MAX_FONT_SCALE = 1.5;

export interface ChatComposerProps {
  value: string;
  onChange: (text: string) => void;
  onSend: () => void;
  /** A send is in flight (the button stays usable for the next message once the text is cleared). */
  sending?: boolean;
  /** 429: send is blocked for a while. */
  rateLimited?: boolean;
  disabled?: boolean;
  maxLength?: number;
  placeholder?: string;
  testID?: string;
}

export function ChatComposer({
  value,
  onChange,
  onSend,
  sending = false,
  rateLimited = false,
  disabled = false,
  maxLength = MESSAGE_MAX_LENGTH,
  placeholder,
  testID = 'chat.composer',
}: ChatComposerProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const chat = theme.layout.chat;
  const empty = value.trim().length === 0;
  const canSend = !empty && !rateLimited && !disabled;
  const showCounter = value.length >= maxLength * COUNTER_FROM;
  const barOpacity = disabled ? theme.layout.disabledOpacity : undefined;

  return (
    <View>
      {rateLimited ? (
        <View testID={`${testID}.rateLimited`} accessibilityLiveRegion="polite" style={[styles.row, { gap: theme.space[1], marginBottom: theme.space[2] }]}>
          <Icon name="timer" size={theme.layout.iconButtonIcon} color="warningOn" />
          <Text variant="caption" color="warningOn" style={styles.grow}>
            {t('messaging.rateLimited')}
          </Text>
        </View>
      ) : null}
      <View
        style={[
          styles.row,
          {
            gap: theme.space[2],
            paddingVertical: theme.space[1],
            paddingStart: theme.space[3],
            paddingEnd: theme.space[1],
            borderRadius: theme.radius.input,
            borderWidth: theme.layout.hairline,
            borderColor: theme.colors.border,
            backgroundColor: theme.colors.surface,
            opacity: barOpacity,
          },
        ]}
      >
        <TextInput
          testID={`${testID}.input`}
          accessibilityLabel={t('messaging.inputLabel')}
          accessibilityState={{ disabled }}
          multiline
          value={value}
          onChangeText={onChange}
          maxLength={maxLength}
          editable={!disabled}
          placeholder={placeholder ?? t('messaging.placeholder')}
          placeholderTextColor={theme.colors.textMuted}
          maxFontSizeMultiplier={MAX_FONT_SCALE}
          textAlignVertical="center"
          style={[theme.type.body, styles.input, { color: theme.colors.text, maxHeight: chat.inputMaxHeight, paddingVertical: theme.space[2] }]}
        />
        <Pressable
          testID={`${testID}.send`}
          accessibilityRole="button"
          accessibilityLabel={t('messaging.send')}
          accessibilityState={{ disabled: !canSend, busy: sending }}
          disabled={!canSend}
          onPress={onSend}
          hitSlop={(theme.layout.minTouch - chat.sendButton) / 2}
          style={({ pressed }) => [
            styles.send,
            {
              width: chat.sendButton,
              height: chat.sendButton,
              borderRadius: theme.radius.input,
              backgroundColor: theme.colors.accent,
              opacity: !canSend ? theme.layout.disabledOpacity : pressed ? theme.layout.pressedOpacity : 1,
            },
          ]}
        >
          <Icon name="send-horizontal" size={theme.layout.iconButtonIcon} color="onAccent" />
        </Pressable>
      </View>
      {showCounter ? (
        <Text
          testID={`${testID}.counter`}
          variant="caption"
          tabular
          color="warningOn"
          accessibilityLabel={t('common.charCount', { count: value.length, max: maxLength })}
          style={[styles.counter, { marginTop: theme.space[1] }]}
        >
          {isoLTR(`${value.length} / ${maxLength}`)}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  grow: { flex: 1 },
  input: { flex: 1, paddingHorizontal: 0 },
  send: { alignItems: 'center', justifyContent: 'center' },
  counter: { alignSelf: 'flex-end' },
});
