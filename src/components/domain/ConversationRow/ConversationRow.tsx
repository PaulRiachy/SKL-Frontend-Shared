// Blueprint C62 ConversationRow. Messages (#08).
// Prototype (S `chats` @1974): a row in one card: a round initials avatar in the subject colour, the name
// (bold) with the time at the end, the last message on one line under it, and an unread count pill.
// Time like a messaging app: "09:12" today, "Yesterday", "Mon" this week, else "12 Nov".
// Own last message reads "You: …". Read once as one button.
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import type { ConversationSummary } from '../../../api/types/messaging';
import { useLargeText } from '../../../hooks/useLargeText';
import { useLanguage } from '../../../i18n/I18nProvider';
import type { Language } from '../../../i18n/languages';
import { onSubjectFor, subjectColor, useTheme } from '../../../theme';
import { beirutDay, daysBetween, formatDay, formatTime, type DateInput } from '../../../utils/dates';
import { formatBadge } from '../../primitives/IconButton/IconButton';
import { Text } from '../../primitives/Text';

/** "09:12" today · "Yesterday" · "Mon" within the week · "12 Nov" before. */
export function formatChatStamp(at: DateInput, now: Date, t: TFunction, language: Language): string {
  const days = daysBetween(beirutDay(at), beirutDay(now));
  if (days <= 0) {
    return formatTime(at);
  }
  if (days === 1) {
    return t('common.yesterday');
  }
  return formatDay(at, language, days < 7 ? 'weekdayShort' : 'dayMonth');
}

/** "Ms. Khoury" → "MK", "Omar Haddad" → "OH" (prototype: first letters of the first two words). */
export function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(w => w[0]?.toUpperCase() ?? '')
    .join('');
}

export interface ChatAvatarProps {
  name: string;
  subjectCode?: string | null;
  size: number;
  /** On the accent header: a light disc with accent initials (prototype chat header). */
  onAccent?: boolean;
  testID?: string;
}

/** Initials disc. Decorative: the row or header reads the name. */
export function ChatAvatar({ name, subjectCode, size, onAccent = false, testID }: ChatAvatarProps) {
  const theme = useTheme();
  const bg = onAccent ? theme.colors.onAccentFill : subjectCode ? subjectColor(subjectCode) : theme.colors.accent;
  const fg = onAccent ? theme.colors.accentFill : subjectCode ? onSubjectFor(bg) : theme.colors.onAccent;
  return (
    <View
      testID={testID}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={[styles.avatar, { width: size, height: size, borderRadius: theme.radius.pill, backgroundColor: bg }]}
    >
      <Text variant="bodySmall" weight={800} script="latin" maxFontSizeMultiplier={1} style={{ color: fg }}>
        {initialsOf(name)}
      </Text>
    </View>
  );
}

export interface ConversationRowProps {
  conversation: ConversationSummary;
  onPress: (conversation: ConversationSummary) => void;
  /** The screen's "now" (useNow), so every row agrees. */
  now: Date;
  /** Draws the hairline under the row (all but the last row of the card). */
  divider?: boolean;
  testID?: string;
}

export function ConversationRow({ conversation: c, onPress, now, divider = false, testID }: ConversationRowProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { language } = useLanguage();
  const id = testID ?? `messages.row.${c.conversationId}`;
  const time = c.last ? formatChatStamp(c.last.at, now, t, language) : '';
  const preview = c.last ? (c.last.isMine ? t('messaging.youPrefix', { text: c.last.text }) : c.last.text) : t('messaging.noMessagesYet');
  const large = useLargeText();
  const unread = c.unread > 0;
  const label = [
    c.with.name,
    c.with.detail,
    unread ? t('messaging.unreadCount', { count: c.unread }) : undefined,
    preview,
    time,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <Pressable
      testID={id}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={t('messaging.openHint')}
      onPress={() => onPress(c)}
      style={({ pressed }) => [
        styles.row,
        {
          gap: theme.space[3],
          paddingVertical: theme.space[3],
          minHeight: theme.layout.listRowMinHeight,
          borderBottomWidth: divider ? theme.layout.hairline : 0,
          borderBottomColor: theme.colors.border,
          opacity: pressed ? theme.layout.pressedOpacity : 1,
        },
      ]}
    >
      <ChatAvatar name={c.with.name} subjectCode={c.with.subjectCode} size={theme.layout.chat.avatar} />
      <View style={styles.grow}>
        <View style={large ? null : [styles.head, { gap: theme.space[2] }]}>
          <Text variant="body" weight={unread ? 800 : 700} numberOfLines={large ? undefined : 1} style={large ? null : styles.grow}>
            {c.with.name}
          </Text>
          <Text variant="caption" color={unread ? 'accent' : 'textMuted'} tabular testID={`${id}.time`}>
            {time}
          </Text>
        </View>
        <View style={[styles.head, { gap: theme.space[2], marginTop: theme.space[1] }]}>
          <Text variant="bodySmall" color={unread ? 'text' : 'textMuted'} numberOfLines={1} style={styles.grow}>
            {preview}
          </Text>
          {unread ? (
            <View
              testID={`${id}.unread`}
              style={[
                styles.pill,
                {
                  minWidth: theme.layout.countBadge + theme.space[1],
                  minHeight: theme.layout.countBadge + theme.space[1],
                  paddingHorizontal: theme.space[2],
                  borderRadius: theme.radius.pill,
                  backgroundColor: theme.colors.accent,
                },
              ]}
            >
              <Text variant="caption" weight={700} tabular maxFontSizeMultiplier={1.5} style={{ color: theme.colors.onAccent }}>
                {formatBadge(c.unread)}
              </Text>
            </View>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  avatar: { alignItems: 'center', justifyContent: 'center' },
  head: { flexDirection: 'row', alignItems: 'center' },
  grow: { flex: 1 },
  pill: { alignItems: 'center', justifyContent: 'center' },
});
