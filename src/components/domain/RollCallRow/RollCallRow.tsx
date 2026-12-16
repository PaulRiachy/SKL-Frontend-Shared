// Blueprint C67 RollCallRow (teacher roll call #50). Prototype `.list-item`: 36 px initials avatar, the name
// (600, fills the row) and the C26 P/L/A/E pills at the end; the roll number sits under the name (#69
// `rollNumber`). States: default · changed (accent dot: edited since the last save) · saved (check).
// At large font sizes the row wraps and the pills move under the name instead of squeezing it.
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { RollCallStatus } from '../../../api/types/attendance';
import { useLanguage } from '../../../i18n/I18nProvider';
import { useTheme } from '../../../theme';
import { formatNumber } from '../../../utils/format';
import { AttendanceStatusPicker } from '../../inputs/AttendanceStatusPicker';
import { InitialsAvatar, initialsOf } from '../../navigation/InitialsAvatar';
import { Icon } from '../../primitives/Icon';
import { Text } from '../../primitives/Text';

export type RollCallRowState = 'default' | 'changed' | 'saved';

export interface RollCallRowStudent {
  studentId: string;
  fullName: string;
  rollNumber: number;
}

export interface RollCallRowProps {
  student: RollCallRowStudent;
  value: RollCallStatus | null;
  onChange: (status: RollCallStatus) => void;
  minutesLate?: number | null;
  onMinutesLateChange?: (minutes: number) => void;
  state?: RollCallRowState;
  disabled?: boolean;
  testID?: string;
}

export function RollCallRow({
  student,
  value,
  onChange,
  minutesLate,
  onMinutesLateChange,
  state = 'default',
  disabled,
  testID = `rollCallRow.${student.studentId}`,
}: RollCallRowProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { language } = useLanguage();
  const rollLine = t('common.attendance.rollNumber', { number: formatNumber(student.rollNumber, language) });
  const stateLabel = state === 'changed' ? t('common.attendance.notSaved') : state === 'saved' ? t('common.attendance.saved') : undefined;

  return (
    <View testID={testID} style={[styles.row, { gap: theme.space[3], paddingVertical: theme.space[2] }]}>
      <View style={[styles.who, { gap: theme.space[3], flexBasis: theme.layout.rollCallNameMin }]}>
        <InitialsAvatar initials={initialsOf(student.fullName)} size={theme.layout.avatar[40]} bg="accentSoft" fg="accent" />
        <View
          style={styles.name}
          accessible
          accessibilityLabel={[student.fullName, rollLine, stateLabel].filter(Boolean).join(', ')}
        >
          <View style={[styles.nameLine, { gap: theme.space[1] }]}>
            <Text variant="body" weight={600} numberOfLines={2} style={styles.shrink}>
              {student.fullName}
            </Text>
            {state === 'changed' ? (
              <View
                testID={`${testID}.changed`}
                style={{ width: theme.space[2], height: theme.space[2], borderRadius: theme.radius.pill, backgroundColor: theme.colors.accent }}
              />
            ) : null}
            {state === 'saved' ? (
              <View testID={`${testID}.saved`}>
                <Icon name="check" size={theme.layout.buttonSmall.icon} color="successOn" />
              </View>
            ) : null}
          </View>
          <Text variant="caption" color="textMuted">
            {rollLine}
          </Text>
        </View>
      </View>
      <View style={styles.picker}>
        <AttendanceStatusPicker
          value={value}
          onChange={onChange}
          minutesLate={minutesLate}
          onMinutesLateChange={onMinutesLateChange}
          disabled={disabled}
          accessibilityLabel={t('common.attendance.statusFor', { name: student.fullName })}
          testID={`${testID}.picker`}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' },
  who: { flexDirection: 'row', alignItems: 'center', flexGrow: 1, flexShrink: 1 },
  name: { flexShrink: 1 },
  nameLine: { flexDirection: 'row', alignItems: 'center' },
  shrink: { flexShrink: 1 },
  picker: { marginStart: 'auto' },
});
