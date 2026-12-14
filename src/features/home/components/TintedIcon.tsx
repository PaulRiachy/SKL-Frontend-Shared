// The round-cornered icon tile that leads a Home row, tinted by tone (prototype `.icon-btn` in the home lists).
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Icon, type IconName } from '../../../components/primitives/Icon';
import { useTheme, type ColorToken } from '../../../theme';

export type IconTint = 'accent' | 'success' | 'warning' | 'danger' | 'info';

const TINTS: Record<IconTint, { bg: ColorToken; fg: ColorToken }> = {
  accent: { bg: 'accentSoft', fg: 'accent' },
  success: { bg: 'successSoft', fg: 'successOn' },
  warning: { bg: 'warningSoft', fg: 'warningOn' },
  danger: { bg: 'dangerSoft', fg: 'dangerOn' },
  info: { bg: 'infoSoft', fg: 'infoOn' },
};

export function TintedIcon({ icon, tint }: { icon: IconName; tint: IconTint }) {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.tile,
        {
          width: theme.layout.listIcon,
          height: theme.layout.listIcon,
          borderRadius: theme.radius.input,
          backgroundColor: theme.colors[TINTS[tint].bg],
        },
      ]}
    >
      <Icon name={icon} size={theme.layout.iconButtonIcon} color={TINTS[tint].fg} />
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { alignItems: 'center', justifyContent: 'center' },
});
