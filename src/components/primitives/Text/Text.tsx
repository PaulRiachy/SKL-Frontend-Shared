// Blueprint §2.3 Text styles (P1 "Text styles"). Every string in the app renders through this.
import React from 'react';
import { Text as RNText, type TextProps as RNTextProps, type TextStyle } from 'react-native';
import { hasArabic, tabular as tabularStyle, typeStyles, useTheme } from '../../../theme';
import type { ColorToken, Script, TypeVariant } from '../../../theme';

export interface TextProps extends RNTextProps {
  variant?: TypeVariant;
  color?: ColorToken;
  /** Tabular figures: grades, fees, times. */
  tabular?: boolean;
  /** Force a script. Default: Arabic if the string contains Arabic, else the theme's script. */
  script?: Script;
  align?: TextStyle['textAlign'];
}

export const MAX_FONT_SCALE = 2;

export function Text({
  variant = 'body',
  color = 'text',
  tabular,
  script,
  align,
  style,
  children,
  maxFontSizeMultiplier = MAX_FONT_SCALE,
  ...rest
}: TextProps) {
  const theme = useTheme();
  const resolvedScript: Script =
    script ?? (typeof children === 'string' && hasArabic(children) ? 'arabic' : theme.script);
  return (
    <RNText
      {...rest}
      maxFontSizeMultiplier={maxFontSizeMultiplier}
      style={[
        typeStyles[resolvedScript][variant],
        { color: theme.colors[color] },
        tabular ? tabularStyle : null,
        align ? { textAlign: align } : null,
        style,
      ]}
    >
      {children}
    </RNText>
  );
}
