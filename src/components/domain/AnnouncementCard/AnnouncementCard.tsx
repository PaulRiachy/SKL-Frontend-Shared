// School news card (spec-screens #10; prototype S `news` @1809, P `news` @2873; Blueprint C33 Card example).
// Header: an avatar (the cedar logo for school-wide posts, initials for staff), "Ms. Khoury · Maths EB9 B",
// the relative time, then an optional tag (server label) and badge (server label + tone). Then the title and
// body, shown as the server sends them (not translated). Attachments are rows that open in the viewer; a CTA
// button opens its target screen. Highlighted posts get the accent-soft fill and an accent border.
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { Announcement } from '../../../api/types/announcements';
import { useLargeText } from '../../../hooks/useLargeText';
import { useLanguage } from '../../../i18n/I18nProvider';
import { useTheme } from '../../../theme';
import { formatDay, formatTime } from '../../../utils/dates';
import { CedarMark } from '../../navigation/CedarMark';
import { Icon } from '../../primitives/Icon';
import { StatusBadge } from '../../primitives/StatusBadge';
import { Text } from '../../primitives/Text';
import { usePressFeedback } from '../../primitives/usePressFeedback';
import { formatAgo } from '../NotificationRow/NotificationRow';

/** "Ms. Khoury" → "K", "Dr. Hana Rahal" → "HR": honorifics (ending in ".") are skipped. */
export function initialsOf(name: string): string {
  const words = name.split(/\s+/).filter(w => w && !w.endsWith('.'));
  return words
    .slice(0, 2)
    .map(w => w[0]?.toUpperCase() ?? '')
    .join('');
}

export interface AnnouncementCardProps {
  announcement: Announcement;
  now: Date;
  onOpenAttachment?: (announcement: Announcement, index: number) => void;
  /** Opens the detail screen (#10 list). Without it the card shows the whole body (the detail itself). */
  onPress?: (announcement: Announcement) => void;
  testID?: string;
}

export function AnnouncementCard({ announcement: a, now, onOpenAttachment, onPress, testID }: AnnouncementCardProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { language } = useLanguage();
  const pressFeedback = usePressFeedback();
  const id = testID ?? `announcement.${a.id}`;
  const author = a.by.detail ? `${a.by.name} · ${a.by.detail}` : a.by.name;
  const scheduled = a.status === 'scheduled';
  // A scheduled post shows when it goes out, not how long ago it was written.
  const time = scheduled ? t('news.scheduledFor', { day: formatDay(a.at, language, 'medium'), time: formatTime(a.at) }) : formatAgo(a.at, now, t, language);
  const avatar = theme.layout.avatar[40];
  const large = useLargeText();
  const tags = (
    <>
      {scheduled ? <StatusBadge label={t('news.scheduled')} tone="warning" size="S" testID={`${id}.scheduled`} /> : null}
      {a.tag ? <StatusBadge label={a.tag} tone="info" size="S" testID={`${id}.tag`} /> : null}
    </>
  );
  const summary = [author, time, scheduled ? t('news.scheduled') : undefined, a.tag ?? undefined, a.title, a.body].filter(Boolean).join(', ');

  return (
    <View
      testID={id}
      style={[
        styles.card,
        {
          padding: theme.space.cardPadding,
          gap: theme.space[3],
          borderRadius: theme.radius.card,
          backgroundColor: a.isHighlighted ? theme.colors.accentSoft : theme.colors.surface,
          ...(a.isHighlighted ? { borderWidth: theme.layout.hairline, borderColor: theme.colors.accent } : null),
        },
        a.isHighlighted ? null : theme.elevation.card,
      ]}
    >
      <Pressable
        accessible
        accessibilityRole={onPress ? 'button' : undefined}
        accessibilityLabel={summary}
        accessibilityHint={onPress ? t('news.openHint') : undefined}
        disabled={!onPress}
        onPress={() => onPress?.(a)}
        testID={`${id}.open`}
        style={({ pressed }) => [{ gap: theme.space[2] }, onPress ? pressFeedback(pressed) : null]}
      >
        <View style={[styles.row, styles.wrap, { gap: theme.space[3] }]}>
          <View style={[styles.center, { width: avatar, height: avatar, borderRadius: theme.radius.pill, backgroundColor: theme.colors.accentFill }]}>
            {a.scope === 'school' ? (
              <CedarMark logo size={theme.layout.iconButtonIcon + theme.space[1]} testID={`${id}.cedar`} />
            ) : (
              <Text variant="caption" weight={800} color="onAccentFill">
                {initialsOf(a.by.name)}
              </Text>
            )}
          </View>
          <View style={styles.fill}>
            <Text variant="bodySmall" weight={700}>
              {author}
            </Text>
            <Text variant="caption" color="textMuted">
              {time}
            </Text>
          </View>
          {large ? null : tags}
        </View>
        {large && (scheduled || a.tag) ? <View style={[styles.row, styles.wrap, { gap: theme.space[2] }]}>{tags}</View> : null}
        <Text variant="body" weight={800}>
          {a.title}
        </Text>
        <Text variant="bodySmall" color="textMuted" numberOfLines={onPress ? 3 : undefined}>
          {a.body}
        </Text>
      </Pressable>
      {a.attachments.length > 0 ? (
        <View style={{ gap: theme.space[2] }}>
          {a.attachments.map((file, i) => (
            <Pressable
              key={file.fileId}
              onPress={() => onOpenAttachment?.(a, i)}
              disabled={!onOpenAttachment}
              accessibilityRole="button"
              accessibilityLabel={t('news.openAttachment', { name: file.name })}
              testID={`${id}.attachment.${i}`}
              style={({ pressed }) => [
                styles.row,
                {
                  gap: theme.space[2],
                  minHeight: theme.layout.iconButton,
                  paddingHorizontal: theme.space[3],
                  borderRadius: theme.radius.input,
                  backgroundColor: theme.colors.bg,
                },
                pressFeedback(pressed),
              ]}
            >
              <Icon name="paperclip" color="accent" />
              <Text variant="bodySmall" weight={700} numberOfLines={1} style={styles.fill}>
                {file.name}
              </Text>
              <Icon name="chevron-right" color="textMuted" />
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { alignSelf: 'stretch' },
  row: { flexDirection: 'row', alignItems: 'center' },
  wrap: { flexWrap: 'wrap' },
  fill: { flex: 1, minWidth: 0 },
  center: { alignItems: 'center', justifyContent: 'center' },
});
