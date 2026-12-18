// Blueprint C61 NotificationRow. Notifications (#05).
// Prototype (S `notifs` @1969): a card with a tinted icon tile by type, the bold title with the time at
// the end, and the text under it. Unread: accent start bar + accent dot (both, as in the prototype).
// Parent variant: the child's first name as a chip. Read once as one button.
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import type { NotificationItem, NotificationType } from '../../../api/types/notifications';
import { useLargeText } from '../../../hooks/useLargeText';
import { useLanguage } from '../../../i18n/I18nProvider';
import type { Language } from '../../../i18n/languages';
import { useTheme, type ColorToken } from '../../../theme';
import { agoOf, formatDay, type DateInput } from '../../../utils/dates';
import { Icon } from '../../primitives/Icon';
import type { IconName } from '../../primitives/Icon/iconMap';
import { StatusBadge } from '../../primitives/StatusBadge';
import { Text } from '../../primitives/Text';

type Tint = { bg: ColorToken; fg: ColorToken };

const TINTS = {
  success: { bg: 'successSoft', fg: 'successOn' },
  warning: { bg: 'warningSoft', fg: 'warningOn' },
  danger: { bg: 'dangerSoft', fg: 'dangerOn' },
  info: { bg: 'infoSoft', fg: 'infoOn' },
  accent: { bg: 'accentSoft', fg: 'accent' },
} satisfies Record<string, Tint>;

/** Icon and tint per type. Unknown types (newer server) fall back to the bell. */
const TYPE_STYLE: Record<NotificationType, { icon: IconName; tint: Tint }> = {
  grade: { icon: 'chart-column', tint: TINTS.success },
  homework: { icon: 'book', tint: TINTS.warning },
  agenda: { icon: 'clipboard-list', tint: TINTS.warning },
  material: { icon: 'book-open', tint: TINTS.accent },
  exam: { icon: 'graduation-cap', tint: TINTS.info },
  attendance: { icon: 'clock', tint: TINTS.info },
  conduct: { icon: 'star', tint: TINTS.success },
  message: { icon: 'message-circle', tint: TINTS.info },
  teacher: { icon: 'message-circle', tint: TINTS.info },
  announcement: { icon: 'newspaper', tint: TINTS.accent },
  school: { icon: 'bell', tint: TINTS.accent },
  fee: { icon: 'wallet', tint: TINTS.danger },
  submission: { icon: 'inbox', tint: TINTS.accent },
  chat: { icon: 'message-circle', tint: TINTS.info },
  slip: { icon: 'file-signature', tint: TINTS.warning },
  meeting: { icon: 'users', tint: TINTS.info },
  news: { icon: 'newspaper', tint: TINTS.accent },
  document: { icon: 'file-text', tint: TINTS.accent },
  invigilation: { icon: 'shield', tint: TINTS.info },
};
const FALLBACK = { icon: 'bell' as IconName, tint: TINTS.accent };

/** "20 min ago" · "3 h ago" · "Yesterday" · "Thu 12 Nov". */
export function formatAgo(at: DateInput, now: Date, t: TFunction, language: Language): string {
  const ago = agoOf(at, now);
  switch (ago.unit) {
    case 'justNow':
      return t('common.ago.justNow');
    case 'minutes':
      return t('common.ago.minutes', { count: ago.count });
    case 'hours':
      return t('common.ago.hours', { count: ago.count });
    case 'yesterday':
      return t('common.yesterday');
    case 'date':
      return formatDay(ago.date, language, 'medium');
  }
}

export interface NotificationRowProps {
  notification: NotificationItem;
  onPress: (notification: NotificationItem) => void;
  /** The screen's "now" (useNow), so every row agrees. */
  now: Date;
  /** Parents: show the child's first name. */
  showChild?: boolean;
  testID?: string;
}

export function NotificationRow({ notification: n, onPress, now, showChild = false, testID }: NotificationRowProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { language } = useLanguage();
  const large = useLargeText();
  const style = TYPE_STYLE[n.type] ?? FALLBACK;
  const time = formatAgo(n.at, now, t, language);
  const child = showChild && n.studentFirstName ? n.studentFirstName : undefined;
  const id = testID ?? `notifications.row.${n.id}`;
  const label = [n.read ? undefined : t('notifications.unread'), child, n.title, n.text, time].filter(Boolean).join(', ');

  return (
    <Pressable
      testID={id}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={t('notifications.openHint')}
      onPress={() => onPress(n)}
      style={({ pressed }) => [
        styles.row,
        {
          gap: theme.space[3],
          padding: theme.space.cardPadding,
          borderRadius: theme.radius.card,
          backgroundColor: theme.colors.surface,
          // Read: no start border at all, so the dark elevation's outline keeps its own width and colour there.
          ...(n.read ? null : { borderStartWidth: theme.layout.statusBar, borderStartColor: theme.colors.accent }),
          opacity: pressed ? theme.layout.pressedOpacity : 1,
        },
        theme.elevation.card,
      ]}
    >
      <View
        style={[
          styles.icon,
          {
            width: theme.layout.listIcon,
            height: theme.layout.listIcon,
            borderRadius: theme.radius.input,
            backgroundColor: theme.colors[style.tint.bg],
          },
        ]}
      >
        <Icon name={style.icon} size={theme.layout.iconButtonIcon} color={style.tint.fg} />
      </View>
      <View style={styles.grow}>
        <View style={large ? null : [styles.head, { gap: theme.space[2] }]}>
          <Text variant="body" weight={n.read ? 600 : 800} style={large ? null : styles.grow}>
            {n.title}
          </Text>
          <Text variant="caption" color="textMuted" tabular testID={`${id}.time`}>
            {time}
          </Text>
        </View>
        <Text variant="bodySmall" color="textMuted" style={{ marginTop: theme.space[1] }}>
          {n.text}
        </Text>
        {child ? (
          <View style={[styles.chip, { marginTop: theme.space[2] }]}>
            <StatusBadge label={child} tone="neutral" size="S" testID={`${id}.child`} />
          </View>
        ) : null}
      </View>
      {n.read ? null : (
        <View
          testID={`${id}.unread`}
          style={[
            {
              width: theme.layout.unreadDot,
              height: theme.layout.unreadDot,
              borderRadius: theme.radius.pill,
              backgroundColor: theme.colors.accent,
              marginTop: theme.space[2],
            },
          ]}
        />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  icon: { alignItems: 'center', justifyContent: 'center' },
  head: { flexDirection: 'row', alignItems: 'flex-start' },
  grow: { flex: 1 },
  chip: { flexDirection: 'row' },
});
