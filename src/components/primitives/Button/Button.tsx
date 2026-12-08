// Blueprint C13 Button. Sheets and forms (Submit, Save changes, Sign, Pay now, Cancel).
// Height 56, radius 16. One primary button per screen or sheet. Loading keeps the label next to a spinner.
import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';
import { useTheme, type ColorToken } from '../../../theme';
import { Icon, type IconName } from '../Icon';
import { Text } from '../Text';
import { usePressFeedback } from '../usePressFeedback';

export type ButtonVariant = 'primary' | 'secondary' | 'inverse' | 'destructive';

export interface ButtonProps {
  label: string;
  variant?: ButtonVariant;
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  /** Default true (prototype `.btn` is full width). False sizes the button to its label. */
  fullWidth?: boolean;
  onPress: () => void;
  testID?: string;
  /** Defaults to the label. */
  accessibilityLabel?: string;
  accessibilityHint?: string;
}

const tones: Record<ButtonVariant, { bg: ColorToken; fg: ColorToken }> = {
  primary: { bg: 'accent', fg: 'onAccent' },
  secondary: { bg: 'border', fg: 'text' },
  /** On an accent fill (hero cards): white with the fill colour, in both modes (ADR-018). */
  inverse: { bg: 'onAccentFill', fg: 'accentFill' },
  destructive: { bg: 'dangerSoft', fg: 'dangerOn' },
};

export function Button({
  label,
  variant = 'primary',
  icon,
  loading = false,
  disabled = false,
  fullWidth = true,
  onPress,
  testID,
  accessibilityLabel,
  accessibilityHint,
}: ButtonProps) {
  const theme = useTheme();
  const pressFeedback = usePressFeedback();
  const tone = tones[variant];
  const inactive = disabled || loading;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        {
          minHeight: theme.layout.buttonHeight,
          borderRadius: theme.radius.button,
          paddingHorizontal: theme.space[5],
          paddingVertical: theme.space[3],
          gap: theme.space[2],
          backgroundColor: theme.colors[tone.bg],
          alignSelf: fullWidth ? 'stretch' : 'flex-start',
          opacity: disabled ? theme.layout.disabledOpacity : 1,
        },
        pressFeedback(pressed),
      ]}
    >
      {loading ? (
        <ActivityIndicator testID={testID ? `${testID}.spinner` : undefined} color={theme.colors[tone.fg]} />
      ) : icon ? (
        <Icon name={icon} size={theme.layout.iconButtonIcon} color={tone.fg} />
      ) : null}
      <Text variant="body" weight={700} color={tone.fg} align="center">
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
});
