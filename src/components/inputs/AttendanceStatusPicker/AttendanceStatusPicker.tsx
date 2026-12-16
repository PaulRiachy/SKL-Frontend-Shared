// Blueprint C26 AttendanceStatusPicker (teacher roll call #50). Prototype `.att-btns`: four letter pills
// P / L / A / E (FR P/R/A/E, AR ح/م/غ/ب from `common.attendance.letter`). Unselected = surface, hairline border,
// muted letter. Selected = the status tone filled (present success, late warning, absent danger, excused info,
// as AttendanceCounts); the fill is the `…On` shade, which keeps the `surface` letter at least 4.5:1 in both
// modes (the prototype's white on the plain tone is ~3:1, ADR-009). Late opens a minutes-late stepper
// under the pills (blueprint: "Late opens a minutes-late stepper"). Screen readers: a radio group, each pill
// read by its full name; the stepper value is adjustable (swipe up/down) and has − / + buttons.
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  MINUTES_LATE_DEFAULT,
  MINUTES_LATE_MAX,
  MINUTES_LATE_MIN,
  type RollCallStatus,
} from '../../../api/types/attendance';
import { useTheme } from '../../../theme';
import { IconButton } from '../../primitives/IconButton';
import { statusTone, toneColors } from '../../primitives/StatusBadge';
import { Text } from '../../primitives/Text';
import { usePressFeedback } from '../../primitives/usePressFeedback';

export const ATTENDANCE_PICKER_ORDER: readonly RollCallStatus[] = ['present', 'late', 'absent', 'excused'];

export interface AttendanceStatusPickerProps {
  /** null = not marked yet. */
  value: RollCallStatus | null;
  onChange: (status: RollCallStatus) => void;
  /** Shown while `value` is late; defaults to MINUTES_LATE_DEFAULT. */
  minutesLate?: number | null;
  /** Without it, Late shows no stepper. */
  onMinutesLateChange?: (minutes: number) => void;
  /** Read as the group name ("Aya Hassan, attendance"). */
  accessibilityLabel?: string;
  disabled?: boolean;
  testID?: string;
}

export function AttendanceStatusPicker({
  value,
  onChange,
  minutesLate,
  onMinutesLateChange,
  accessibilityLabel,
  disabled = false,
  testID = 'attendancePicker',
}: AttendanceStatusPickerProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const pressFeedback = usePressFeedback();
  const size = theme.layout.attendancePill;
  const slop = Math.max(0, (theme.layout.minTouch - size) / 2);
  const minutes = minutesLate ?? MINUTES_LATE_DEFAULT;
  const showStepper = value === 'late' && !!onMinutesLateChange;
  const step = (delta: number) =>
    onMinutesLateChange?.(Math.min(MINUTES_LATE_MAX, Math.max(MINUTES_LATE_MIN, minutes + delta)));

  return (
    <View testID={testID} style={[styles.column, { gap: theme.space[2] }]}>
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={accessibilityLabel}
        style={[styles.row, { gap: theme.space[1] }]}
      >
        {ATTENDANCE_PICKER_ORDER.map(status => {
          const selected = value === status;
          const fill = toneColors[statusTone(status)].fg;
          return (
            <Pressable
              key={status}
              testID={`${testID}.${status}`}
              accessibilityRole="radio"
              accessibilityLabel={t(`common.attendance.${status}`)}
              accessibilityState={{ checked: selected, disabled }}
              disabled={disabled}
              hitSlop={{ top: slop, bottom: slop }}
              onPress={() => {
                if (!selected) {
                  onChange(status);
                }
              }}
              style={({ pressed }) => [
                styles.pill,
                {
                  width: size,
                  height: size,
                  borderRadius: theme.radius.badge,
                  borderWidth: theme.layout.hairline,
                  borderColor: selected ? theme.colors[fill] : theme.colors.border,
                  backgroundColor: selected ? theme.colors[fill] : theme.colors.surface,
                  opacity: disabled ? theme.layout.disabledOpacity : 1,
                },
                pressFeedback(pressed),
              ]}
            >
              <Text variant="bodySmall" weight={800} color={selected ? 'surface' : 'textMuted'} maxFontSizeMultiplier={1.3}>
                {t(`common.attendance.letter.${status}`)}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {showStepper ? (
        <View testID={`${testID}.stepper`} style={[styles.row, styles.stepper, { gap: theme.space[1] }]}>
          <IconButton
            icon="minus"
            variant="plain"
            disabled={disabled || minutes <= MINUTES_LATE_MIN}
            onPress={() => step(-1)}
            accessibilityLabel={t('common.attendance.fewerMinutes')}
            testID={`${testID}.minus`}
          />
          <Text
            testID={`${testID}.minutes`}
            variant="bodySmall"
            weight={700}
            color="warningOn"
            tabular
            accessible
            accessibilityRole="adjustable"
            accessibilityLabel={t('common.attendance.minutesLateLabel')}
            accessibilityValue={{ min: MINUTES_LATE_MIN, max: MINUTES_LATE_MAX, now: minutes, text: t('common.attendance.minutesLate', { count: minutes }) }}
            accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
            onAccessibilityAction={e => step(e.nativeEvent.actionName === 'increment' ? 1 : -1)}
          >
            {t('common.attendance.minutesLate', { count: minutes })}
          </Text>
          <IconButton
            icon="plus"
            variant="plain"
            disabled={disabled || minutes >= MINUTES_LATE_MAX}
            onPress={() => step(1)}
            accessibilityLabel={t('common.attendance.moreMinutes')}
            testID={`${testID}.plus`}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  column: { alignItems: 'flex-end' },
  row: { flexDirection: 'row', alignItems: 'center' },
  stepper: { justifyContent: 'flex-end' },
  pill: { alignItems: 'center', justifyContent: 'center' },
});
