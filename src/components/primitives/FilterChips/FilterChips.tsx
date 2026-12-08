// Blueprint C21 FilterChips. Homework, materials subjects, conduct, notifications.
// Single select in a scrollable row. Filtering happens on the phone (no request).
// Prototype `.chip`: pill, surface + hairline border, 13 px; active = accent fill, onAccent text.
// The visual height is `layout.chipHeight`; hitSlop brings the touch target to 44.
import React from 'react';
import { Pressable, ScrollView, StyleSheet } from 'react-native';
import { useTheme } from '../../../theme';
import { Text } from '../Text';
import { usePressFeedback } from '../usePressFeedback';

export interface FilterChipOption<K extends string = string> {
  key: K;
  label: string;
  count?: number;
}

export interface FilterChipsProps<K extends string = string> {
  options: FilterChipOption<K>[];
  value: K;
  onChange: (key: K) => void;
  /** Read as the group name ("Filter homework"). */
  accessibilityLabel?: string;
  /** Side padding of the scroll content, so the row can bleed to the screen edges. Default: screen padding. */
  inset?: number;
  testID?: string;
}

export function FilterChips<K extends string = string>({
  options,
  value,
  onChange,
  accessibilityLabel,
  inset,
  testID = 'filterChips',
}: FilterChipsProps<K>) {
  const theme = useTheme();
  const pressFeedback = usePressFeedback();
  const slop = (theme.layout.minTouch - theme.layout.chipHeight) / 2;

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      testID={testID}
      accessibilityRole="radiogroup"
      accessibilityLabel={accessibilityLabel}
      contentContainerStyle={{
        gap: theme.space[2],
        paddingHorizontal: inset ?? theme.space.screenPadding,
        paddingVertical: slop,
      }}
    >
      {options.map(option => {
        const selected = option.key === value;
        const hasCount = typeof option.count === 'number';
        return (
          <Pressable
            key={option.key}
            testID={`${testID}.${option.key}`}
            accessibilityRole="radio"
            accessibilityLabel={hasCount ? `${option.label}, ${option.count}` : option.label}
            accessibilityState={{ checked: selected, selected }}
            hitSlop={{ top: slop, bottom: slop }}
            onPress={() => {
              if (!selected) {
                onChange(option.key);
              }
            }}
            style={({ pressed }) => [
              styles.chip,
              {
                minHeight: theme.layout.chipHeight,
                minWidth: theme.layout.minTouch,
                paddingHorizontal: theme.space[3],
                gap: theme.space[1],
                borderRadius: theme.radius.pill,
                borderWidth: theme.layout.hairline,
                borderColor: selected ? theme.colors.accent : theme.colors.border,
                backgroundColor: selected ? theme.colors.accent : theme.colors.surface,
              },
              pressFeedback(pressed),
            ]}
          >
            <Text variant="bodySmall" weight={selected ? 700 : 600} color={selected ? 'onAccent' : 'text'} numberOfLines={1}>
              {option.label}
            </Text>
            {hasCount ? (
              <Text variant="caption" weight={700} tabular color={selected ? 'onAccent' : 'textMuted'}>
                {String(option.count)}
              </Text>
            ) : null}
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  chip: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
});
