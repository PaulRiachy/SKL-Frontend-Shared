// Blueprint C14 TextField. Edit profile, sign in, excuse note, slip name, document request.
// Variants: text · email · phone · password (show/hide) · read-only (grey fill, lock icon).
// Decision (C14 notes): in Edit profile only the phone is editable; name and email are read-only.
import React, { useState } from 'react';
import { I18nManager, StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../../theme';
import { Icon } from '../Icon';
import { IconButton } from '../IconButton';
import { MAX_FONT_SCALE, Text } from '../Text';
import { useBufferedText } from '../useBufferedText';
import { FieldShell, type FieldRequirement } from './FieldShell';

export type TextFieldType = 'text' | 'email' | 'phone' | 'password';

type PassThrough = Omit<
  TextInputProps,
  'value' | 'onChange' | 'onChangeText' | 'style' | 'secureTextEntry' | 'multiline' | 'placeholderTextColor' | 'editable'
>;

/** For `ref.current?.focus()` from the previous field's `onSubmitEditing`. */
export type TextFieldHandle = React.ComponentRef<typeof TextInput>;

export interface TextFieldProps extends PassThrough {
  ref?: React.Ref<TextFieldHandle>;
  label: string;
  value: string;
  onChange: (text: string) => void;
  placeholder?: string;
  error?: string;
  helper?: string;
  readOnly?: boolean;
  disabled?: boolean;
  type?: TextFieldType;
  requirement?: FieldRequirement;
  /** On the input itself, so Detox can type into it. Messages get `<testID>.error` / `.helper`. */
  testID?: string;
}

const typeProps: Record<TextFieldType, Partial<TextInputProps>> = {
  text: {},
  email: {
    keyboardType: 'email-address',
    autoCapitalize: 'none',
    autoCorrect: false,
    autoComplete: 'email',
    textContentType: 'emailAddress',
  },
  phone: { keyboardType: 'phone-pad', autoComplete: 'tel', textContentType: 'telephoneNumber' },
  password: { autoCapitalize: 'none', autoCorrect: false, autoComplete: 'password', textContentType: 'password' },
};

/** U+200E LEFT-TO-RIGHT MARK. */
const LRM = '\u200e';

/** Emails, phone numbers and passwords stay left-to-right in Arabic (Blueprint §2.6). */
const ltrTypes: ReadonlySet<TextFieldType> = new Set(['email', 'phone', 'password']);

export function TextField({
  ref,
  label,
  value,
  onChange,
  placeholder,
  error,
  helper,
  readOnly = false,
  disabled = false,
  type = 'text',
  requirement,
  testID,
  onFocus,
  onBlur,
  accessibilityHint,
  ...rest
}: TextFieldProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const [focused, setFocused] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const editable = !readOnly && !disabled;
  // Android picks a field's direction from its first strong letter. A phone number has none, so in Arabic
  // "+961 …" would show the "+" on the right: an invisible left-to-right mark in front settles it.
  const [text, onChangeText] = useBufferedText(value, onChange);
  const markLtr = type === 'phone' && I18nManager.isRTL && text !== '';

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
    >
      {readOnly ? (
        // Text, not an input: a long value wraps instead of being cut where it can't be scrolled (C22).
        <View
          testID={testID}
          accessible
          accessibilityLabel={`${label}, ${value}`}
          accessibilityHint={accessibilityHint ?? t('common.readOnly')}
          style={[styles.input, styles.readOnly, { minHeight: theme.layout.inputHeight, paddingVertical: theme.space[2] }]}
        >
          <Text variant="body" style={ltrTypes.has(type) && styles.ltr}>
            {value}
          </Text>
        </View>
      ) : (
      <TextInput
        ref={ref}
        {...typeProps[type]}
        {...rest}
        testID={testID}
        accessibilityLabel={requirement ? `${label}, ${t(`common.${requirement}`)}` : label}
        accessibilityHint={accessibilityHint ?? error ?? helper}
        accessibilityState={{ disabled: !editable }}
        value={markLtr ? `${LRM}${text}` : text}
        onChangeText={type === 'phone' ? raw => onChangeText(raw.split(LRM).join('')) : onChangeText}
        placeholder={placeholder}
        placeholderTextColor={theme.colors.textMuted}
        editable={editable}
        secureTextEntry={type === 'password' && !revealed}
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
          { color: theme.colors.text, minHeight: theme.layout.inputHeight },
          ltrTypes.has(type) && styles.ltr,
        ]}
      />
      )}
      {type === 'password' && editable ? (
        <IconButton
          variant="plain"
          icon={revealed ? 'eye-off' : 'eye'}
          accessibilityLabel={`${revealed ? t('common.hidePassword') : t('common.showPassword')}, ${label}`}
          testID={testID ? `${testID}.reveal` : undefined}
          onPress={() => setRevealed(v => !v)}
        />
      ) : null}
      {readOnly ? (
        <Icon name="lock" size={theme.layout.iconButtonIcon} color="textMuted" testID={testID ? `${testID}.lock` : undefined} />
      ) : null}
    </FieldShell>
  );
}

const styles = StyleSheet.create({
  input: { flex: 1, paddingHorizontal: 0, paddingVertical: 0 },
  readOnly: { justifyContent: 'center' },
  // Logical start alignment would flip in RTL; these values are always written left to right.
  ltr: { writingDirection: 'ltr', textAlign: 'left' },
});
