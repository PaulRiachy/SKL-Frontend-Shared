// Blueprint C24 WeekStrip. Agenda (#22): prototype `.ag-week` (prev arrow · 5 day pills · next arrow) and
// the legend under it (signed / not signed yet / upcoming dots, "Signed n/m" at the end).
// A pill: weekday, date number, status dot. Selected = accent fill (onAccent text, the dot gets a ring in the
// fill colour); today = accent outline. Status comes from the API (`statusByDate`), never computed here.
// The arrows mirror in RTL (direction icons); the pills keep Mon→Fri reading order (row flips in RTL).
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useLargeText, useTextWidth } from '../../../hooks/useLargeText';
import { useLanguage } from '../../../i18n/I18nProvider';
import { useTheme, type ColorToken } from '../../../theme';
import { addSchoolDays, formatDay } from '../../../utils/dates';
import { IconButton } from '../../primitives/IconButton';
import { Text } from '../../primitives/Text';
import { usePressFeedback } from '../../primitives/usePressFeedback';

export type WeekDayStatus = 'signed' | 'unsigned' | 'upcoming';

export interface WeekStripProps {
  /** The week's Monday. */
  weekOf: string;
  /** Selected school date. */
  value: string;
  statusByDate: Record<string, WeekDayStatus | undefined>;
  onChange: (date: string) => void;
  onPrevWeek?: () => void;
  onNextWeek?: () => void;
  /** Today (Beirut): outlined when it is in the week. */
  today?: string;
  /** Legend under the strip (Agenda). Default true. */
  legend?: boolean;
  testID?: string;
}

const dotColor: Record<WeekDayStatus, ColorToken> = {
  signed: 'success',
  unsigned: 'warning',
  upcoming: 'border',
};

export function WeekStrip({
  weekOf,
  value,
  statusByDate,
  onChange,
  onPrevWeek,
  onNextWeek,
  today,
  legend = true,
  testID = 'weekStrip',
}: WeekStripProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { language } = useLanguage();
  const pressFeedback = usePressFeedback();
  const days = [0, 1, 2, 3, 4].map(i => addSchoolDays(weekOf, i));
  const dot = theme.layout.weekStrip.dot;
  // Large text: the five days wrap instead of cutting their names.
  const large = useLargeText();
  const pillWidth = useTextWidth(theme.layout.minTouch);

  // "Signed n/m" over the past days of the week (today included), from the API statuses.
  const pastDays = days.filter(d => statusByDate[d] && statusByDate[d] !== 'upcoming');
  const signedCount = pastDays.filter(d => statusByDate[d] === 'signed').length;

  return (
    <View style={{ gap: theme.space[2] }} testID={testID}>
      <View style={[styles.row, { gap: theme.space[1] }]}>
        <IconButton
          icon="chevron-left"
          variant="plain"
          onPress={onPrevWeek ?? (() => undefined)}
          disabled={!onPrevWeek}
          accessibilityLabel={t('agenda.prevWeek')}
          testID={`${testID}.prev`}
        />
        <View style={[styles.row, styles.days, large ? styles.wrap : null, { gap: theme.space[1] }]} accessibilityRole="tablist" accessibilityLabel={t('agenda.days')}>
          {days.map(date => {
            const selected = date === value;
            const isToday = date === today;
            const status = statusByDate[date];
            const label = [
              formatDay(date, language, 'long'),
              isToday ? t('common.today') : undefined,
              status ? t(`agenda.status.${status}`) : undefined,
            ]
              .filter(Boolean)
              .join(', ');
            return (
              <Pressable
                key={date}
                testID={`${testID}.${date}`}
                accessibilityRole="tab"
                accessibilityLabel={label}
                accessibilityState={{ selected }}
                onPress={() => {
                  if (!selected) {
                    onChange(date);
                  }
                }}
                style={({ pressed }) => [
                  styles.pill,
                  large ? { flexBasis: pillWidth } : null,
                  {
                    minHeight: theme.layout.weekStrip.pillHeight,
                    paddingVertical: theme.space[2],
                    gap: theme.space[1],
                    borderRadius: theme.radius.input,
                    borderWidth: isToday && !selected ? theme.layout.focusBorder : theme.layout.hairline,
                    borderColor: selected || isToday ? theme.colors.accent : theme.colors.border,
                    backgroundColor: selected ? theme.colors.accent : theme.colors.surface,
                  },
                  pressFeedback(pressed),
                ]}
              >
                <Text variant="caption" weight={600} color={selected ? 'onAccent' : 'textMuted'} numberOfLines={1} adjustsFontSizeToFit>
                  {formatDay(date, language, language === 'ar' ? 'weekday' : 'weekdayShort')}
                </Text>
                <Text variant="title2" weight={800} color={selected ? 'onAccent' : 'text'} tabular>
                  {Number(date.slice(8, 10)).toString()}
                </Text>
                <View
                  testID={`${testID}.${date}.dot.${status ?? 'none'}`}
                  style={{
                    width: dot,
                    height: dot,
                    borderRadius: dot / 2,
                    backgroundColor: status ? theme.colors[dotColor[status]] : undefined,
                    borderWidth: selected && status ? theme.layout.hairline : undefined,
                    borderColor: theme.colors.onAccent,
                  }}
                />
              </Pressable>
            );
          })}
        </View>
        <IconButton
          icon="chevron-right"
          variant="plain"
          onPress={onNextWeek ?? (() => undefined)}
          disabled={!onNextWeek}
          accessibilityLabel={t('agenda.nextWeek')}
          testID={`${testID}.next`}
        />
      </View>
      {legend ? (
        <View style={[styles.row, styles.wrap, { gap: theme.space[3], paddingHorizontal: theme.space[1] }]} testID={`${testID}.legend`}>
          {(['signed', 'unsigned', 'upcoming'] as const).map(s => (
            <View key={s} style={[styles.row, { gap: theme.space[1] }]}>
              <View style={{ width: dot, height: dot, borderRadius: dot / 2, backgroundColor: theme.colors[dotColor[s]] }} />
              <Text variant="caption" color="textMuted">
                {t(`agenda.legend.${s}`)}
              </Text>
            </View>
          ))}
          {pastDays.length > 0 ? (
            <Text variant="caption" weight={700} color="text" style={styles.end} testID={`${testID}.signedCount`}>
              {t('agenda.legend.count', { signed: signedCount, total: pastDays.length })}
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  days: { flex: 1 },
  wrap: { flexWrap: 'wrap' },
  pill: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  end: { marginStart: 'auto' },
});
