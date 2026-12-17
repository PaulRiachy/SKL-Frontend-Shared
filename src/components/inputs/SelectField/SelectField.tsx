// SelectField (uncatalogued, C32): a dropdown. Same frame as TextField (label above, 12 px box, danger border and
// message on error), a value with a chevron; a tap opens a BottomSheet with one ListRow per option and a check on
// the current one. Used where a short list of values is chosen (conduct, effort). Two sit side by side in a row:
// the frame is `flex: 1` friendly and the value truncates to one line.
import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../../theme';
import { ListRow } from '../../data-display/ListRow';
import { BottomSheet } from '../../overlays/BottomSheet';
import { Icon } from '../../primitives/Icon';
import { Text } from '../../primitives/Text';
import { FieldShell, type FieldRequirement } from '../../primitives/TextField/FieldShell';

export interface SelectOption<K extends string = string> {
  key: K;
  label: string;
}

export interface SelectFieldProps<K extends string = string> {
  label: string;
  options: SelectOption<K>[];
  /** null / undefined = nothing chosen (the placeholder shows). */
  value: K | null | undefined;
  onChange: (key: K) => void;
  /** Shown while nothing is chosen. Default: the "Choose" string. */
  placeholder?: string;
  /** Title of the sheet. Default: the label. */
  sheetTitle?: string;
  requirement?: FieldRequirement;
  error?: string;
  helper?: string;
  disabled?: boolean;
  /** Shows the value as text, no sheet. */
  readOnly?: boolean;
  testID?: string;
}

export function SelectField<K extends string = string>({
  label,
  options,
  value,
  onChange,
  placeholder,
  sheetTitle,
  requirement,
  error,
  helper,
  disabled = false,
  readOnly = false,
  testID = 'selectField',
}: SelectFieldProps<K>) {
  const theme = useTheme();
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const chosen = options.find(o => o.key === value);
  const shown = chosen?.label ?? placeholder ?? t('common.choose');
  const interactive = !disabled && !readOnly;

  return (
    <>
      <FieldShell label={label} requirement={requirement} focused={open} error={error} helper={helper} readOnly={readOnly} disabled={disabled} testID={testID}>
        <Pressable
          testID={testID}
          disabled={!interactive}
          onPress={() => setOpen(true)}
          accessibilityRole="button"
          accessibilityLabel={`${label}, ${chosen ? chosen.label : t('common.choose')}`}
          accessibilityHint={interactive ? t('common.selectHint') : undefined}
          accessibilityState={{ disabled: !interactive, expanded: open }}
          style={[styles.pressable, { minHeight: theme.layout.inputHeight, gap: theme.space[2] }]}
        >
          <Text variant="body" color={chosen ? 'text' : 'textMuted'} numberOfLines={1} style={styles.value} testID={`${testID}.value`}>
            {shown}
          </Text>
          {interactive ? <Icon name="chevron-down" color="textMuted" /> : null}
        </Pressable>
      </FieldShell>
      <BottomSheet visible={open} onClose={() => setOpen(false)} title={sheetTitle ?? label} testID={`${testID}.sheet`}>
        <View>
          {options.map((o, i) => (
            <ListRow
              key={o.key}
              title={o.label}
              trailing={o.key === value ? <Icon name="check" color="accent" /> : undefined}
              onPress={() => {
                setOpen(false);
                onChange(o.key);
              }}
              divider={i < options.length - 1}
              accessibilityRole="radio"
              accessibilityState={{ checked: o.key === value }}
              testID={`${testID}.option.${o.key}`}
            />
          ))}
        </View>
      </BottomSheet>
    </>
  );
}

const styles = StyleSheet.create({
  pressable: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  value: { flex: 1 },
});
