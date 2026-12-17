// Blueprint C15 TextArea. Note to the teacher, excuse note, conduct reply, chat composer (multiline).
// Variants: optional · required · with counter. The counter turns warning near the limit (90 %).
import React, { useState } from 'react';
import { StyleSheet, TextInput, type TextInputProps } from 'react-native';
import { useTranslation } from 'react-i18next';
import { isoLTR } from '../../../i18n/isoLTR';
import { useTheme } from '../../../theme';
import { MAX_FONT_SCALE, Text } from '../Text';
import { useBufferedText } from '../useBufferedText';
import { FieldShell, type FieldRequirement } from '../TextField/FieldShell';

type PassThrough = Omit<
  TextInputProps,
  'value' | 'onChange' | 'onChangeText' | 'style' | 'multiline' | 'placeholderTextColor' | 'editable' | 'maxLength'
>;

export interface TextAreaProps extends PassThrough {
  label: string;
  value: string;
  onChange: (text: string) => void;
  /** Spec limits: 500 (notes) or 1000 (conduct reply, chat). */
  maxLength: number;
  placeholder?: string;
  requirement?: FieldRequirement;
  error?: string;
  helper?: string;
  readOnly?: boolean;
  disabled?: boolean;
  /** Default true. */
  showCounter?: boolean;
  testID?: string;
}

/** Share of maxLength at which the counter turns to the warning tone. */
export const COUNTER_WARN_AT = 0.9;

export function TextArea({
  label,
  value,
  onChange,
  maxLength,
  placeholder,
  requirement,
  error,
  helper,
  readOnly = false,
  disabled = false,
  showCounter = true,
  testID,
  onFocus,
  onBlur,
  accessibilityHint,
  ...rest
}: TextAreaProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const [focused, setFocused] = useState(false);
  const editable = !readOnly && !disabled;
  const [text, onChangeText] = useBufferedText(value, onChange);
  const near = text.length >= maxLength * COUNTER_WARN_AT;

  return (
    <FieldShell
      label={label}
      requirement={requirement}
      focused={focused && editable}
      error={error}
      helper={helper}
      readOnly={readOnly}
      disabled={disabled}
      testID={testID}
      trailingMessage={
        showCounter ? (
          <Text
            testID={testID ? `${testID}.counter` : undefined}
            variant="caption"
            tabular
            color={near ? 'warningOn' : 'textMuted'}
            accessibilityLabel={t('common.charCount', { count: text.length, max: maxLength })}
          >
            {isoLTR(`${text.length} / ${maxLength}`)}
          </Text>
        ) : null
      }
    >
      <TextInput
        {...rest}
        testID={testID}
        accessibilityLabel={requirement ? `${label}, ${t(`common.${requirement}`)}` : label}
        accessibilityHint={accessibilityHint ?? error ?? (readOnly ? t('common.readOnly') : helper)}
        accessibilityState={{ disabled: !editable }}
        multiline
        textAlignVertical="top"
        value={text}
        onChangeText={onChangeText}
        maxLength={maxLength}
        placeholder={placeholder}
        placeholderTextColor={theme.colors.textMuted}
        editable={editable}
        maxFontSizeMultiplier={MAX_FONT_SCALE}
        onFocus={e => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={e => {
          setFocused(false);
          onBlur?.(e);
        }}
        style={[
          theme.type.body,
          styles.input,
          { color: theme.colors.text, minHeight: theme.layout.textAreaMinHeight, paddingVertical: theme.space[3] },
        ]}
      />
    </FieldShell>
  );
}

const styles = StyleSheet.create({
  input: { flex: 1, paddingHorizontal: 0 },
});
