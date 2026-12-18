// Blueprint C29 StatusBadge. Everywhere a status is shown. Radius 8, …Soft tint fill.
// Text uses the …On tones (ADR-015) so it reaches 4.5:1 on the tint. The status → tone map is fixed:
// the phone never derives a status, it only displays the one the API returns.
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme, type ColorToken } from '../../../theme';
import { Text } from '../Text';

export type StatusTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';
export type StatusBadgeSize = 'S' | 'M';

/** Blueprint C29 fixed mapping (homework, attendance, fees). */
export const statusToneMap = {
  todo: 'info',
  missing: 'danger',
  submitted: 'neutral',
  marked: 'success',
  present: 'success',
  late: 'warning',
  absent: 'danger',
  excused: 'info',
  unpaid: 'warning',
  partial: 'info',
  overdue: 'danger',
  paid: 'success',
} as const satisfies Record<string, StatusTone>;

export type KnownStatus = keyof typeof statusToneMap;

export function statusTone(status: KnownStatus): StatusTone {
  return statusToneMap[status];
}

export const toneColors: Record<StatusTone, { bg: ColorToken; fg: ColorToken }> = {
  success: { bg: 'successSoft', fg: 'successOn' },
  warning: { bg: 'warningSoft', fg: 'warningOn' },
  danger: { bg: 'dangerSoft', fg: 'dangerOn' },
  info: { bg: 'infoSoft', fg: 'infoOn' },
  neutral: { bg: 'neutralSoft', fg: 'neutralOn' },
};

export interface StatusBadgeProps {
  label: string;
  tone: StatusTone;
  size?: StatusBadgeSize;
  /** Let a long label wrap (Profile's term average at large font scales). Default: one line. */
  wrap?: boolean;
  testID?: string;
}

export function StatusBadge({ label, tone, size = 'M', wrap = false, testID }: StatusBadgeProps) {
  const theme = useTheme();
  const colors = toneColors[tone];
  return (
    <View
      testID={testID}
      style={[
        styles.base,
        {
          minHeight: theme.layout.statusBadge[size],
          paddingHorizontal: size === 'S' ? theme.space[2] : theme.space[3],
          borderRadius: theme.radius.badge,
          backgroundColor: theme.colors[colors.bg],
        },
      ]}
    >
      <Text variant="caption" weight={700} color={colors.fg} numberOfLines={wrap ? undefined : 1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  base: { alignSelf: 'flex-start', flexShrink: 1, alignItems: 'center', justifyContent: 'center' },
});
