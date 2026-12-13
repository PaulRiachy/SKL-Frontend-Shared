// Blueprint C33 Card. Base of every card: surface, radius 20, padding 16, soft shadow (border in dark).
// Variants: plain · tinted (warning, danger) · accent hero · accentSoft (intro) · with a start-side status bar.
// On the accent tone, children should use `onAccentFill` text.
import React from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme, type ColorToken } from '../../../theme';
import { usePressFeedback } from '../usePressFeedback';

export type CardTone = 'plain' | 'warning' | 'danger' | 'accent' | 'accentSoft';
export type CardStatusBar = 'success' | 'warning' | 'danger' | 'info';

interface CardBaseProps {
  tone?: CardTone;
  statusBar?: CardStatusBar;
  accessibilityHint?: string;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
  children: React.ReactNode;
}

/** A pressable card must say what it opens. */
export type CardProps = CardBaseProps &
  ({ onPress?: undefined; accessibilityLabel?: string } | { onPress: () => void; accessibilityLabel: string });

const toneFill: Record<CardTone, { bg: ColorToken; border?: ColorToken }> = {
  plain: { bg: 'surface' },
  warning: { bg: 'warningSoft', border: 'warning' },
  danger: { bg: 'dangerSoft', border: 'danger' },
  accent: { bg: 'accentFill' },
  accentSoft: { bg: 'accentSoft' },
};

export function Card({
  tone = 'plain',
  statusBar,
  onPress,
  accessibilityLabel,
  accessibilityHint,
  disabled = false,
  style,
  testID,
  children,
}: CardProps) {
  const theme = useTheme();
  const pressFeedback = usePressFeedback();
  const fill = toneFill[tone];
  const frame: StyleProp<ViewStyle> = [
    {
      backgroundColor: theme.colors[fill.bg],
      borderRadius: theme.radius.card,
      padding: theme.space.cardPadding,
      paddingStart: statusBar ? theme.space.cardPadding + theme.layout.statusBar : theme.space.cardPadding,
    },
    tone === 'plain' ? theme.elevation.card : null,
    fill.border ? { borderWidth: theme.layout.hairline, borderColor: theme.colors[fill.border] } : null,
    style,
  ];
  const bar = statusBar ? (
    <View
      testID={testID ? `${testID}.statusBar` : undefined}
      style={[
        styles.bar,
        {
          width: theme.layout.statusBar,
          borderTopStartRadius: theme.radius.card,
          borderBottomStartRadius: theme.radius.card,
          backgroundColor: theme.colors[statusBar],
        },
      ]}
    />
  ) : null;

  if (!onPress) {
    return (
      <View testID={testID} style={frame}>
        {bar}
        {children}
      </View>
    );
  }
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [frame, pressFeedback(pressed)]}
    >
      {bar}
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: { position: 'absolute', start: 0, top: 0, bottom: 0 },
});
