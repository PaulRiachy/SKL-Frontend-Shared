// Blueprint C22 SegmentedControl. Exam timetable (Day by day / Completed), Class materials (By lesson /
// Revision / Textbooks), Gradebook tabs. 2 or 3 equal segments.
// Prototype `.seg`: neutral track (radius 12, padding 4); active = surface pill with a soft shadow and accent
// text 13/700, the others muted. Read as tabs.
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { HUGE_TEXT_SCALE, useLargeText } from '../../../hooks/useLargeText';
import { stripBidi } from '../../../i18n/isoLTR';
import { useTheme } from '../../../theme';
import { Text } from '../Text';
import { usePressFeedback } from '../usePressFeedback';

export interface Segment<K extends string = string> {
  key: K;
  label: string;
}

export interface SegmentedControlProps<K extends string = string> {
  segments: Segment<K>[];
  value: K;
  onChange: (key: K) => void;
  /** Default 'tab'. 'radio' for a choice in a form (C27): read as one, and always stacked at the biggest text. */
  kind?: 'tab' | 'radio';
  disabled?: boolean;
  /** The group's name for screen readers ("Language"), when a visible label sits outside it. */
  accessibilityLabel?: string;
  testID?: string;
}

export function SegmentedControl<K extends string = string>({
  segments,
  value,
  onChange,
  kind = 'tab',
  disabled = false,
  accessibilityLabel,
  testID = 'segmented',
}: SegmentedControlProps<K>) {
  const theme = useTheme();
  const inset = theme.space[1];
  const pressFeedback = usePressFeedback();
  // Three labels side by side break mid-word at the biggest text sizes: one per line then.
  const huge = useLargeText(HUGE_TEXT_SCALE);
  const radio = kind === 'radio';
  const stacked = huge && (radio || segments.length > 2);
  return (
    <View
      testID={testID}
      accessibilityRole={radio ? 'radiogroup' : 'tablist'}
      accessibilityLabel={accessibilityLabel}
      style={[
        stacked ? null : styles.track,
        { padding: inset, gap: inset, borderRadius: theme.radius.input, backgroundColor: theme.colors.neutralSoft },
      ]}
    >
      {segments.map(segment => {
        const selected = segment.key === value;
        return (
          <Pressable
            key={segment.key}
            testID={`${testID}.${segment.key}`}
            accessibilityRole={kind}
            accessibilityLabel={stripBidi(segment.label)}
            accessibilityState={radio ? { checked: selected, disabled } : { selected, disabled }}
            disabled={disabled}
            hitSlop={{ top: inset, bottom: inset }}
            onPress={() => {
              if (!selected) {
                onChange(segment.key);
              }
            }}
            style={({ pressed }) => [
              styles.segment,
              stacked ? null : styles.grow,
              {
                minHeight: theme.layout.chipHeight,
                paddingHorizontal: theme.space[2],
                borderRadius: theme.radius.badge,
              },
              selected
                ? [{ backgroundColor: theme.colors.surface }, theme.isDark ? null : theme.elevation.card]
                : pressFeedback(pressed),
            ]}
          >
            <Text variant="bodySmall" weight={700} color={selected ? 'accent' : 'textMuted'} align="center" numberOfLines={2}>
              {segment.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { flexDirection: 'row' },
  segment: { alignItems: 'center', justifyContent: 'center' },
  grow: { flex: 1 },
});
