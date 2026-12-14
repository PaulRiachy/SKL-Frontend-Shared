// Blueprint C25 SlotGrid. Book a slot (#45): the 10-minute slots of a meeting evening, four in a row.
// Prototype `.slots` / `.slot` @3071: available = surface with a hairline, taken = muted and struck through, mine = accent
// fill, picked = accent outline on accent soft. A clash (another meeting of the family then) gets its own warning look,
// as the blueprint lists it apart from taken. Both can't be picked. The legend names the states on show.
// Times stay left-to-right; the grid itself follows the layout direction. Fewer columns at large text.
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { MeetingSlot, SlotStatus } from '../../../api/types/meetings';
import { HUGE_TEXT_SCALE, useLargeText } from '../../../hooks/useLargeText';
import { useTheme, type ColorToken } from '../../../theme';
import { Text } from '../../primitives/Text';
import { usePressFeedback } from '../../primitives/usePressFeedback';

const LOOK: Record<SlotStatus | 'picked', { bg: ColorToken; border: ColorToken; text: ColorToken }> = {
  available: { bg: 'surface', border: 'border', text: 'text' },
  taken: { bg: 'neutralSoft', border: 'neutralSoft', text: 'neutralOn' },
  clash: { bg: 'warningSoft', border: 'warningSoft', text: 'warningOn' },
  mine: { bg: 'accent', border: 'accent', text: 'onAccent' },
  picked: { bg: 'accentSoft', border: 'accent', text: 'text' },
};
const LEGEND: readonly SlotStatus[] = ['available', 'taken', 'clash', 'mine'];

export interface SlotGridProps {
  slots: MeetingSlot[];
  /** The picked time, not booked yet. */
  value?: string | null;
  /** An available slot, or the booked one. */
  onSelect: (time: string) => void;
  /** Nothing can be picked (sending, booking closed). */
  disabled?: boolean;
  testID?: string;
}

export function SlotGrid({ slots, value, onSelect, disabled = false, testID = 'slotGrid' }: SlotGridProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const pressFeedback = usePressFeedback();
  const large = useLargeText();
  const huge = useLargeText(HUGE_TEXT_SCALE);
  const columns = huge ? 2 : large ? 3 : 4;
  const rows = Array.from({ length: Math.ceil(slots.length / columns) }, (_, i) => slots.slice(i * columns, (i + 1) * columns));
  const shown = LEGEND.filter(status => slots.some(s => s.status === status));

  return (
    <View style={{ gap: theme.space[3] }} testID={testID}>
      <View style={{ gap: theme.space[2] }}>
        {rows.map(row => (
          <View key={row[0].time} style={[styles.row, { gap: theme.space[2] }]}>
            {row.map(({ time, status }) => {
              const picked = status === 'available' && time === value;
              const look = LOOK[picked ? 'picked' : status];
              const off = disabled || status === 'taken' || status === 'clash';
              return (
                <Pressable
                  key={time}
                  testID={`${testID}.${time}`}
                  accessibilityRole="button"
                  accessibilityLabel={`${time}, ${t(`meetings.slot.${status}`)}`}
                  accessibilityState={{ selected: picked, disabled: off }}
                  disabled={off}
                  onPress={() => onSelect(time)}
                  style={({ pressed }) => [
                    styles.slot,
                    {
                      minHeight: theme.layout.minTouch,
                      borderRadius: theme.radius.input,
                      borderWidth: theme.layout.focusBorder,
                      borderColor: theme.colors[look.border],
                      backgroundColor: theme.colors[look.bg],
                    },
                    pressFeedback(pressed),
                  ]}
                >
                  <Text
                    variant="bodySmall"
                    weight={700}
                    tabular
                    script="latin"
                    color={look.text}
                    style={status === 'taken' ? styles.struck : undefined}
                  >
                    {time}
                  </Text>
                </Pressable>
              );
            })}
            {/* Keeps the last row's slots as wide as the others. */}
            {Array.from({ length: columns - row.length }, (_, i) => (
              <View key={`filler-${i}`} style={styles.slot} />
            ))}
          </View>
        ))}
      </View>
      {/* Every slot already says its state. */}
      <View
        testID={`${testID}.legend`}
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
        style={[styles.legend, { gap: theme.space[3] }]}
      >
        {shown.map(status => (
          <View key={status} style={[styles.key, { gap: theme.space[1] }]}>
            <View
              style={{
                width: theme.space[3],
                height: theme.space[3],
                borderRadius: theme.space[1],
                borderWidth: theme.layout.hairline,
                borderColor: theme.colors[LOOK[status].border],
                backgroundColor: theme.colors[LOOK[status].bg],
              }}
            />
            <Text variant="caption" color="textMuted" style={styles.keyText}>
              {t(`meetings.slot.${status}`)}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  slot: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  struck: { textDecorationLine: 'line-through' },
  legend: { flexDirection: 'row', flexWrap: 'wrap' },
  key: { flexDirection: 'row', alignItems: 'center' },
  keyText: { flexShrink: 1 },
});
