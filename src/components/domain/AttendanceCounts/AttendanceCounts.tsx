// Blueprint C65 AttendanceCounts. Attendance (#25, student and parent; later the teacher roll call header):
// prototype `.row.mt12` of four count chips, "Present 31 · Late 1 · Absent 0 · Excused 1", coloured with the
// fixed attendance tones (C29 statusToneMap: present success, late warning, absent danger, excused info).
// The counts come from the API; the screen passes present = daysAttended − late (ADR-021).
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { AttendanceStatus } from '../../../api/types/attendance';
import { useTheme } from '../../../theme';
import { statusTone, toneColors } from '../../primitives/StatusBadge';
import { Text } from '../../primitives/Text';

export type AttendanceCountsValue = Record<AttendanceStatus, number>;

export interface AttendanceCountsProps {
  counts: AttendanceCountsValue;
  testID?: string;
}

const ORDER: AttendanceStatus[] = ['present', 'late', 'absent', 'excused'];

export function AttendanceCounts({ counts, testID = 'attendanceCounts' }: AttendanceCountsProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  return (
    <View
      testID={testID}
      accessibilityRole="summary"
      accessibilityLabel={t('attendance.countsLabel')}
      style={[styles.row, { gap: theme.space[2] }]}
    >
      {ORDER.map(status => {
        const c = toneColors[statusTone(status)];
        const label = t(`common.attendance.${status}`);
        return (
          <View
            key={status}
            testID={`${testID}.${status}`}
            accessible
            accessibilityLabel={`${label}: ${counts[status]}`}
            style={[
              styles.chip,
              {
                gap: theme.space[1],
                minHeight: theme.layout.chipHeight,
                paddingHorizontal: theme.space[3],
                borderRadius: theme.radius.pill,
                backgroundColor: theme.colors[c.bg],
              },
            ]}
          >
            <Text variant="bodySmall" weight={600} color={c.fg}>
              {label}
            </Text>
            <Text variant="bodySmall" weight={800} color={c.fg} tabular>
              {String(counts[status])}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap' },
  chip: { flexDirection: 'row', alignItems: 'center' },
});
