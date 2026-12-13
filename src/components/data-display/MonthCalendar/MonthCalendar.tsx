// Blueprint C38 MonthCalendar. Calendar (#07): one month, weeks from Monday (prototype `calWD`), prev/next.
// Prototype `.cal` card: month title + two chevron buttons, weekday initials, a 7-column grid of square
// cells. Today = accentSoft fill + accent text; selected = accent fill + onAccent text. Days outside the
// month are blank. Dots: one per distinct item type, at most 3, in the type colour (ADR-020; the
// prototype's "last event wins" single dot was a demo shortcut). Tapping the selected day clears it.
// Cells are at least 44 pt tall (touch target) and the dots sit under the number in the flow, so a large
// font grows the cell instead of covering them.
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { CalendarItemType } from '../../../api/types/calendar';
import { useLanguage } from '../../../i18n/I18nProvider';
import { eventColorFor, useTheme } from '../../../theme';
import { formatDay } from '../../../utils/dates';
import { monthGrid, type MonthKey } from '../../../utils/month';
import { IconButton } from '../../primitives/IconButton';
import { Text } from '../../primitives/Text';
import { usePressFeedback } from '../../primitives/usePressFeedback';

export interface MonthCalendarProps {
  /** 'YYYY-MM'. */
  month: MonthKey;
  /** The type of every item per day ('YYYY-MM-DD' → types, repeats allowed): dots per distinct type, count per item. */
  eventsByDate: Readonly<Record<string, readonly CalendarItemType[]>>;
  /** Selected day, or null for none. */
  value: string | null;
  onChange: (date: string | null) => void;
  onMonthChange: (direction: -1 | 1) => void;
  /** Today's date ('YYYY-MM-DD'). */
  today: string;
  testID?: string;
}

export function MonthCalendar({ month, eventsByDate, value, onChange, onMonthChange, today, testID = 'monthCalendar' }: MonthCalendarProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { language } = useLanguage();
  const pressFeedback = usePressFeedback();
  const rows = monthGrid(month);
  const initials = Array.from(t('calendar.weekInitials'));
  const title = formatDay(`${month}-01`, language, 'monthYear');
  const gap = theme.space[1];

  return (
    <View
      testID={testID}
      style={[
        {
          padding: theme.space[3],
          borderRadius: theme.radius.card,
          backgroundColor: theme.colors.surface,
          borderWidth: theme.layout.hairline,
          borderColor: theme.colors.border,
        },
        theme.elevation.card,
      ]}
    >
      <View style={[styles.head, { marginBottom: theme.space[2] }]}>
        <Text variant="title2" weight={800} accessibilityRole="header" accessibilityLiveRegion="polite" style={styles.title} testID={`${testID}.title`}>
          {title}
        </Text>
        <View style={[styles.row, { gap: theme.space[2] }]}>
          <IconButton
            icon="chevron-left"
            variant="plain"
            onPress={() => onMonthChange(-1)}
            accessibilityLabel={t('calendar.prevMonth')}
            testID={`${testID}.prev`}
          />
          <IconButton
            icon="chevron-right"
            variant="plain"
            onPress={() => onMonthChange(1)}
            accessibilityLabel={t('calendar.nextMonth')}
            testID={`${testID}.next`}
          />
        </View>
      </View>

      <View style={[styles.row, { gap, marginBottom: theme.space[1] }]} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        {initials.map((letter, i) => (
          <Text key={i} variant="caption" weight={700} color="textMuted" align="center" style={styles.cell}>
            {letter}
          </Text>
        ))}
      </View>

      <View style={{ gap }}>
        {rows.map((week, r) => (
          <View key={r} style={[styles.row, { gap }]}>
            {week.map((date, c) => {
              if (!date) {
                return <View key={`b${c}`} style={styles.cell} />;
              }
              const selected = date === value;
              const isToday = date === today;
              const itemTypes = eventsByDate[date] ?? [];
              const types = [...new Set(itemTypes)];
              const dayLabel = [
                formatDay(date, language, 'long'),
                isToday ? t('common.today') : undefined,
                itemTypes.length ? t('calendar.dayEvents', { count: itemTypes.length }) : undefined,
              ]
                .filter(Boolean)
                .join(', ');
              return (
                <Pressable
                  key={date}
                  testID={`${testID}.day.${date}`}
                  accessibilityRole="button"
                  accessibilityLabel={dayLabel}
                  accessibilityState={{ selected }}
                  onPress={() => onChange(selected ? null : date)}
                  style={({ pressed }) => [
                    styles.cell,
                    styles.day,
                    {
                      minHeight: theme.layout.minTouch,
                      paddingVertical: theme.space[1],
                      gap: theme.space[1] / 2,
                      borderRadius: theme.radius.input,
                      backgroundColor: selected ? theme.colors.accent : isToday ? theme.colors.accentSoft : undefined,
                    },
                    pressFeedback(pressed),
                  ]}
                >
                  <Text
                    variant="bodySmall"
                    weight={selected || isToday ? 800 : 600}
                    color={selected ? 'onAccent' : isToday ? 'accent' : 'text'}
                    tabular
                  >
                    {String(Number(date.slice(8, 10)))}
                  </Text>
                  {types.length ? (
                    <View testID={`${testID}.dots.${date}`} style={[styles.dots, { gap: theme.space[1] / 2, height: theme.layout.calendar.dot }]}>
                      {types.slice(0, theme.layout.calendar.maxDots).map(type => (
                        <View
                          key={type}
                          style={{
                            width: theme.layout.calendar.dot,
                            height: theme.layout.calendar.dot,
                            borderRadius: theme.layout.calendar.dot / 2,
                            backgroundColor: selected ? theme.colors.onAccent : theme.colors[eventColorFor(type).hue],
                          }}
                        />
                      ))}
                    </View>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  row: { flexDirection: 'row' },
  title: { flexShrink: 1 },
  cell: { flex: 1 },
  day: { alignItems: 'center', justifyContent: 'center' },
  dots: { flexDirection: 'row' },
});
