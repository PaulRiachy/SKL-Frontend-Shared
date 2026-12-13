// Blueprint C41 BreakDivider. Timetable (#06) between periods: break and lunch break.
// Prototype `ttBreak`: the time under the timetable's time column (TimelineRow `timeOutside`), a hairline that
// fills the row, the label, then a short stub at the end. Muted caption text. Read as one line.
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTextWidth } from '../../../hooks/useLargeText';
import { isoLTR } from '../../../i18n/isoLTR';
import { useLanguage } from '../../../i18n/I18nProvider';
import { useTheme } from '../../../theme';
import { formatTime } from '../../../utils/dates';
import { Text } from '../../primitives/Text';

export interface BreakDividerProps {
  /** Bell time 'HH:mm' when the break starts. */
  time: string;
  /** 'Break' / 'Lunch break' (server label or a local string). */
  label: string;
  testID?: string;
}

export function BreakDivider({ time, label, testID = 'breakDivider' }: BreakDividerProps) {
  const theme = useTheme();
  const { language } = useLanguage();
  const timeWidth = useTextWidth(theme.layout.timeColumn);
  const shown = formatTime(time);
  const rule = { height: theme.layout.hairline, backgroundColor: theme.colors.border };

  return (
    <View
      testID={testID}
      accessible
      accessibilityLabel={`${label}, ${shown}`}
      style={[styles.row, { gap: theme.space[3], paddingVertical: theme.space[1] }]}
    >
      <View style={[styles.time, { width: timeWidth }]}>
        <Text variant="caption" weight={600} color="textMuted" tabular>
          {language === 'ar' ? isoLTR(shown) : shown}
        </Text>
      </View>
      <View style={[styles.grow, rule]} />
      <Text variant="caption" weight={600} color="textMuted" numberOfLines={1}>
        {label}
      </Text>
      <View style={[rule, { width: theme.space[5] }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  time: { alignItems: 'center' },
  grow: { flex: 1 },
});
