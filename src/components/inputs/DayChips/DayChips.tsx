// Blueprint C23 DayChips. Timetable (#06): Mon–Fri, one week per request, the chips filter on the phone.
// Prototype `.chip-scroll` + `.chip` (pill, surface + hairline; active = accent fill, onAccent text).
// Today (Asia/Beirut, the default selection) keeps an accent outline and accent text when not selected.
// The chips share the row evenly (user review 2026-12-08: Mon–Fri fill the row); when the labels need more
// room (Arabic full day names, large fonts) the row scrolls instead of truncating. hitSlop gives a 44 target.
import React, { useCallback, useRef } from 'react';
import { Pressable, ScrollView, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../../theme';
import { Text } from '../../primitives/Text';
import { usePressFeedback } from '../../primitives/usePressFeedback';

export interface DayChip {
  /** School date 'YYYY-MM-DD' (the key). */
  date: string;
  /** Short label ('Mon', 'lun.', 'الاثنين'). */
  label: string;
  /** Read by screen readers ('Monday 16 November'). Defaults to the label. */
  accessibilityLabel?: string;
}

export interface DayChipsProps {
  days: DayChip[];
  value: string;
  onChange: (date: string) => void;
  /** Today's date, marked when it is one of the days. */
  today?: string;
  /** Read as the group name ("Day of the week"). */
  accessibilityLabel?: string;
  testID?: string;
}

export function DayChips({ days, value, onChange, today, accessibilityLabel, testID = 'dayChips' }: DayChipsProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const pressFeedback = usePressFeedback();
  const slop = (theme.layout.minTouch - theme.layout.chipHeight) / 2;
  // When the row scrolls, the selected day (today at first) must not sit outside the screen.
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const reveal = useCallback(
    (x: number) => scroll.current?.scrollTo({ x: Math.max(0, x - theme.space[6]), animated: false }),
    [theme.space],
  );

  return (
    <ScrollView
      ref={scroll}
      horizontal
      showsHorizontalScrollIndicator={false}
      testID={testID}
      accessibilityRole="tablist"
      accessibilityLabel={accessibilityLabel}
      contentContainerStyle={[styles.row, { gap: theme.space[2], paddingVertical: slop }]}
    >
      {days.map(day => {
        const selected = day.date === value;
        const isToday = day.date === today;
        const label = [day.accessibilityLabel ?? day.label, isToday ? t('common.today') : undefined]
          .filter(Boolean)
          .join(', ');
        return (
          <Pressable
            key={day.date}
            testID={`${testID}.${day.date}`}
            accessibilityRole="tab"
            onLayout={selected ? e => reveal(e.nativeEvent.layout.x) : undefined}
            accessibilityLabel={label}
            accessibilityState={{ selected }}
            hitSlop={{ top: slop, bottom: slop }}
            onPress={() => {
              if (!selected) {
                onChange(day.date);
              }
            }}
            style={({ pressed }) => [
              styles.chip,
              {
                minHeight: theme.layout.chipHeight,
                minWidth: theme.layout.minTouch,
                paddingHorizontal: theme.space[2],
                borderRadius: theme.radius.pill,
                borderWidth: isToday && !selected ? theme.layout.focusBorder : theme.layout.hairline,
                borderColor: selected || isToday ? theme.colors.accent : theme.colors.border,
                backgroundColor: selected ? theme.colors.accent : theme.colors.surface,
              },
              pressFeedback(pressed),
            ]}
          >
            <Text
              variant="bodySmall"
              weight={selected || isToday ? 700 : 600}
              color={selected ? 'onAccent' : isToday ? 'accent' : 'text'}
              numberOfLines={1}
            >
              {day.label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { flexGrow: 1 },
  chip: { flexGrow: 1, alignItems: 'center', justifyContent: 'center' },
});
