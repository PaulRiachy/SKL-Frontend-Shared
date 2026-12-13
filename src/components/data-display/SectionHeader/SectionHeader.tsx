// Blueprint C32 SectionHeader. Homework groups, Home sections, Grades "By subject".
// Variants: title with count · tone (Missing in red) · end-side hint or action link.
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useLargeText } from '../../../hooks/useLargeText';
import { useTheme, type ColorToken } from '../../../theme';
import { Text } from '../../primitives/Text';

export type SectionHeaderTone = 'default' | 'danger';

export interface SectionHeaderAction {
  label: string;
  onPress: () => void;
  /** Default: the label. */
  accessibilityLabel?: string;
  testID?: string;
}

export interface SectionHeaderProps {
  title: string;
  count?: number;
  tone?: SectionHeaderTone;
  /** Muted text at the end (for example "Due this week"). Ignored when an action is given. */
  hint?: string;
  action?: SectionHeaderAction;
  testID?: string;
}

export function SectionHeader({ title, count, tone = 'default', hint, action, testID }: SectionHeaderProps) {
  const theme = useTheme();
  const titleColor: ColorToken = tone === 'danger' ? 'dangerOn' : 'text';
  const large = useLargeText();
  const hasCount = typeof count === 'number';
  return (
    <View testID={testID} style={large && (action || hint) ? null : [styles.row, { gap: theme.space[2], minHeight: theme.layout.minTouch }]}>
      <View style={[styles.title, { gap: theme.space[2] }]}>
        <Text variant="body" weight={800} color={titleColor} accessibilityRole="header" numberOfLines={2} style={styles.shrink}>
          {hasCount ? `${title} · ${count}` : title}
        </Text>
      </View>
      {action ? (
        <Pressable
          testID={action.testID}
          accessibilityRole="link"
          accessibilityLabel={action.accessibilityLabel ?? action.label}
          onPress={action.onPress}
          hitSlop={theme.space[2]}
          style={({ pressed }) => [
            styles.link,
            { minHeight: theme.layout.minTouch, opacity: pressed ? theme.layout.pressedOpacity : 1 },
          ]}
        >
          <Text variant="bodySmall" weight={700} color="accent">
            {action.label}
          </Text>
        </Pressable>
      ) : hint ? (
        <Text variant="caption" color="textMuted" style={styles.shrink}>
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { flexDirection: 'row', alignItems: 'center', flexShrink: 1 },
  shrink: { flexShrink: 1 },
  link: { justifyContent: 'center' },
});
