// Blueprint C39 EventRow. Calendar (#07) list, later the exam list. Prototype calendar row: a date block on
// the start side (day number in the type colour, "Wed Nov" under it), a type bar, then the title and the
// type (+ time). Colours come from EVENT_COLORS (ADR-020). Pressable (pressed state) only with `onPress`.
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { CalendarItemType } from '../../../api/types/calendar';
import { useTextWidth } from '../../../hooks/useLargeText';
import { isoLTR } from '../../../i18n/isoLTR';
import { useLanguage } from '../../../i18n/I18nProvider';
import { eventColorFor, useTheme } from '../../../theme';
import { formatDay, formatTime, formatTimeRange } from '../../../utils/dates';
import { Text } from '../../primitives/Text';
import { usePressFeedback } from '../../primitives/usePressFeedback';

export interface EventRowProps {
  /** School date 'YYYY-MM-DD'. */
  date: string;
  title: string;
  type: CalendarItemType;
  /** Bell-style time 'HH:mm'. */
  start?: string;
  end?: string;
  /** Last day of a multi-day event. */
  endDate?: string;
  /** Server category ("trip"…): a label when it adds to the type. */
  category?: string;
  location?: string;
  /** Extra line part, e.g. the child's first name for parents. */
  subtitle?: string;
  onPress?: () => void;
  /** Read after the summary when pressable ("Opens the homework"). */
  accessibilityHint?: string;
  testID?: string;
}

export function EventRow({
  date,
  title,
  type,
  endDate,
  category,
  location,
  start,
  end,
  subtitle,
  onPress,
  accessibilityHint,
  testID = 'eventRow',
}: EventRowProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { language } = useLanguage();
  const pressFeedback = usePressFeedback();
  const colors = eventColorFor(type);
  const dateWidth = useTextWidth(theme.layout.eventDateBlock);
  const ltr = (s: string) => (language === 'ar' ? isoLTR(s) : s);

  const day = String(Number(date.slice(8, 10)));
  const weekday = formatDay(date, language, 'weekdayMonth');
  const time = start
    ? end
      ? formatTimeRange(start, end, language)
      : ltr(formatTime(start))
    : undefined;
  const categoryLabel = category && category !== type ? t(`calendar.category.${category}`, { defaultValue: '' }) : '';
  const until = endDate && endDate > date ? t('calendar.until', { day: formatDay(endDate, language, 'dayMonth') }) : '';
  const meta = [t(`calendar.type.${type}`), categoryLabel, until, time, location, subtitle]
    .filter(Boolean)
    .join(' · ');
  const label = [formatDay(date, language, 'long'), title, meta].join(', ');

  const content = (
    <>
      <View style={[styles.dateBlock, { width: dateWidth }]}>
        <Text variant="title2" weight={800} color={colors.text} tabular>
          {day}
        </Text>
        <Text variant="caption" color="textMuted" align="center">
          {weekday}
        </Text>
      </View>
      <View
        style={[
          styles.bar,
          {
            width: theme.layout.statusBar,
            borderRadius: theme.layout.statusBar,
            backgroundColor: theme.colors[colors.hue],
          },
        ]}
      />
      <View style={styles.grow}>
        <Text variant="body" weight={700}>
          {title}
        </Text>
        <Text
          variant="caption"
          color="textMuted"
          testID={`${testID}.meta`}
        >
          {meta}
        </Text>
      </View>
    </>
  );

  const box = [
    styles.row,
    {
      gap: theme.space[3],
      padding: theme.space[3],
      borderRadius: theme.radius.card,
      backgroundColor: theme.colors.surface,
      borderWidth: theme.layout.hairline,
      borderColor: theme.colors.border,
    },
    theme.elevation.card,
  ];

  if (onPress) {
    return (
      <Pressable
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityHint={accessibilityHint}
        onPress={onPress}
        style={({ pressed }) => [...box, pressFeedback(pressed)]}
      >
        {content}
      </Pressable>
    );
  }
  return (
    <View testID={testID} accessible accessibilityLabel={label} style={box}>
      {content}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  dateBlock: { alignItems: 'center' },
  bar: { alignSelf: 'stretch' },
  grow: { flex: 1 },
});
