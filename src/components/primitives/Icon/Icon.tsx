// Blueprint §2.5 Icons: Lucide outline, 1.75 stroke, 24 grid; direction icons mirror in RTL.
import React from 'react';
import { I18nManager } from 'react-native';
import { useTheme, type ColorToken } from '../../../theme';
import { directionalIcons, iconMap, type IconName } from './iconMap';

export interface IconProps {
  name: IconName;
  size?: number;
  color?: ColorToken;
  /** Defaults to true for direction icons (back, chevrons, send); pass false to opt out. */
  mirror?: boolean;
  /** Icons are decorative unless a label is given. */
  accessibilityLabel?: string;
  testID?: string;
}

export function Icon({ name, size, color = 'text', mirror, accessibilityLabel, testID }: IconProps) {
  const theme = useTheme();
  const Glyph = iconMap[name];
  const shouldMirror = (mirror ?? directionalIcons.has(name)) && I18nManager.isRTL;
  return (
    <Glyph
      size={size ?? theme.layout.iconSize}
      strokeWidth={theme.layout.iconStroke}
      color={theme.colors[color]}
      style={shouldMirror ? mirrored : undefined}
      testID={testID}
      accessible={!!accessibilityLabel}
      accessibilityLabel={accessibilityLabel}
      importantForAccessibility={accessibilityLabel ? 'yes' : 'no-hide-descendants'}
    />
  );
}

const mirrored = { transform: [{ scaleX: -1 }] };
