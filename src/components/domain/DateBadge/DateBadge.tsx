// Blueprint C42 DateBadge (with ExamRow). Exam timetable (#19): prototype `.dblock` (50 wide, radius 12):
// weekday over the day number over the month. `next` = accent fill with onAccentFill text (the next exam);
// `later` = surface with a hairline border. Decorative for screen readers: the row reads the full date.
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTextWidth } from '../../../hooks/useLargeText';
import { useLanguage } from '../../../i18n/I18nProvider';
import { useTheme } from '../../../theme';
import { formatDay } from '../../../utils/dates';
import { Text } from '../../primitives/Text';

export type DateBadgeVariant = 'next' | 'later';

export interface DateBadgeProps {
  /** School date 'YYYY-MM-DD'. */
  date: string;
  variant?: DateBadgeVariant;
  testID?: string;
}

export function DateBadge({ date, variant = 'later', testID = 'dateBadge' }: DateBadgeProps) {
  const theme = useTheme();
  const { language } = useLanguage();
  const width = useTextWidth(theme.layout.dateBadge);
  const next = variant === 'next';
  const small = next ? 'onAccentFill' : 'textMuted';
  // Arabic has no abbreviations (dates.ts): the full words, shrunk to fit.
  const weekday = formatDay(date, language, language === 'ar' ? 'weekday' : 'weekdayShort');
  const month = formatDay(date, language, language === 'ar' ? 'dayMonth' : 'short').replace(/^\d+\s*/, '');

  return (
    <View
      testID={testID}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={[
        styles.box,
        {
          width,
          paddingVertical: theme.space[2],
          paddingHorizontal: theme.space[1],
          borderRadius: theme.radius.input,
          borderWidth: theme.layout.hairline,
          borderColor: next ? theme.colors.accentFill : theme.colors.border,
          backgroundColor: next ? theme.colors.accentFill : theme.colors.surface,
        },
      ]}
    >
      <Text variant="overline" color={small} numberOfLines={1} adjustsFontSizeToFit>
        {weekday}
      </Text>
      <Text variant="title2" weight={800} color={next ? 'onAccentFill' : 'text'} tabular>
        {String(Number(date.slice(8, 10)))}
      </Text>
      <Text variant="overline" color={small} numberOfLines={1} adjustsFontSizeToFit>
        {month}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', justifyContent: 'center' },
});
