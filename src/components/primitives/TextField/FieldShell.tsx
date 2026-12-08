// Internal: the label / box / message frame shared by TextField (C14) and TextArea (C15).
// Prototype `.field`: label above (12.5 / 600, muted), box radius 12, 1 px border, accent border on focus,
// danger border + message on error, grey fill when read-only.
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../../theme';
import { Text } from '../Text';

export type FieldRequirement = 'required' | 'optional';

export interface FieldShellProps {
  label: string;
  requirement?: FieldRequirement;
  focused: boolean;
  error?: string;
  helper?: string;
  readOnly?: boolean;
  disabled?: boolean;
  testID?: string;
  /** Right under the box, at the end side (TextArea counter). */
  trailingMessage?: React.ReactNode;
  children: React.ReactNode;
}

export function FieldShell({
  label,
  requirement,
  focused,
  error,
  helper,
  readOnly,
  disabled,
  testID,
  trailingMessage,
  children,
}: FieldShellProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const borderColor = error ? theme.colors.danger : focused ? theme.colors.accent : theme.colors.border;
  const message = error ?? helper;
  return (
    <View style={[{ gap: theme.space[2] }, disabled && { opacity: theme.layout.disabledOpacity }]}>
      <View style={[styles.row, { gap: theme.space[1] }]}>
        <Text variant="bodySmall" weight={600} color="textMuted" importantForAccessibility="no">
          {label}
        </Text>
        {requirement ? (
          <Text variant="caption" color="textMuted" importantForAccessibility="no">
            {`· ${t(`common.${requirement}`)}`}
          </Text>
        ) : null}
      </View>
      <View
        testID={testID ? `${testID}.box` : undefined}
        style={[
          styles.row,
          {
            borderWidth: theme.layout.hairline,
            borderColor,
            borderRadius: theme.radius.input,
            backgroundColor: readOnly ? theme.colors.bg : theme.colors.surface,
            paddingHorizontal: theme.space[4],
            gap: theme.space[2],
          },
        ]}
      >
        {children}
      </View>
      {message || trailingMessage ? (
        <View style={[styles.row, { gap: theme.space[2] }]}>
          <View style={styles.grow} accessibilityLiveRegion={error ? 'polite' : 'none'}>
            {message ? (
              <Text
                testID={testID ? `${testID}.${error ? 'error' : 'helper'}` : undefined}
                variant="caption"
                color={error ? 'dangerOn' : 'textMuted'}
              >
                {message}
              </Text>
            ) : null}
          </View>
          {trailingMessage}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  grow: { flex: 1 },
});
