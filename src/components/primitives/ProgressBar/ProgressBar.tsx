// Progress bar used by C37 ProgressRow and C46 LockedCountdownCard (prototype `.progress`: 6 tall, fully
// rounded). The fill grows from the start edge (it follows RTL). The track is the fill colour at low opacity
// (dataviz "meter": the track is a lighter step of the same hue) unless a track colour is given.
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme, type ColorToken } from '../../../theme';

const TRACK_OPACITY = 0.16;

export interface ProgressBarProps {
  /** 0–1 (clamped). */
  value: number;
  /** Theme token, default accent. */
  color?: ColorToken;
  /** Server colour (CMS subject colour); wins over `color`. */
  rawColor?: string;
  /** Read by screen readers with the value (e.g. "Mathematics 17.9 out of 20"). Omit when a parent row reads it. */
  accessibilityLabel?: string;
  testID?: string;
}

export function ProgressBar({ value, color = 'accent', rawColor, accessibilityLabel, testID }: ProgressBarProps) {
  const theme = useTheme();
  const fill = rawColor ?? theme.colors[color];
  const pct = Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
  const height = theme.layout.progressBar;
  return (
    <View
      testID={testID}
      accessible={!!accessibilityLabel}
      accessibilityRole={accessibilityLabel ? 'progressbar' : undefined}
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={accessibilityLabel ? { min: 0, max: 100, now: Math.round(pct * 100) } : undefined}
      importantForAccessibility={accessibilityLabel ? 'yes' : 'no-hide-descendants'}
      style={[styles.track, { height, borderRadius: theme.radius.pill }]}
    >
      <View style={[StyleSheet.absoluteFill, { backgroundColor: fill, opacity: TRACK_OPACITY, borderRadius: theme.radius.pill }]} />
      <View style={{ width: `${pct * 100}%`, height, backgroundColor: fill, borderRadius: theme.radius.pill }} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { width: '100%', overflow: 'hidden', flexDirection: 'row' },
});
