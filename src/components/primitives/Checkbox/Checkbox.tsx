// Blueprint C17 Checkbox. "I have read today's agenda", consent on slips, report-card acknowledgement.
// The checkmark is never mirrored in RTL (Blueprint §2.6). Light haptic on change (§2.5).
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTheme } from '../../../theme';
import { haptics } from '../../../utils/haptics';
import { Icon } from '../Icon';
import { Text } from '../Text';

export interface CheckboxProps {
  checked: boolean;
  label: string;
  onChange: (next: boolean) => void;
  disabled?: boolean;
  testID?: string;
}

export function Checkbox({ checked, label, onChange, disabled = false, testID }: CheckboxProps) {
  const theme = useTheme();
  const box = theme.layout.checkbox;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{ checked, disabled }}
      disabled={disabled}
      onPress={() => {
        haptics.light();
        onChange(!checked);
      }}
      style={({ pressed }) => [
        styles.row,
        {
          minHeight: theme.layout.minTouch,
          gap: theme.space[3],
          opacity: disabled ? theme.layout.disabledOpacity : pressed ? theme.layout.pressedOpacity : 1,
        },
      ]}
    >
      <View
        testID={testID ? `${testID}.box` : undefined}
        style={[
          styles.box,
          {
            width: box,
            height: box,
            borderRadius: theme.radius.badge,
            borderWidth: theme.layout.focusBorder,
            borderColor: checked ? theme.colors.accent : theme.colors.textMuted,
            backgroundColor: checked ? theme.colors.accent : theme.colors.surface,
          },
        ]}
      >
        {checked ? (
          <Icon name="check" mirror={false} size={theme.layout.iconButtonIcon} color="onAccent" testID={testID ? `${testID}.check` : undefined} />
        ) : null}
      </View>
      <Text variant="body" style={styles.label}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  box: { alignItems: 'center', justifyContent: 'center' },
  label: { flex: 1 },
});
