// #02 Forgot / reset password: placeholder (C08). Every prototype has an inert "Forgot?" link; the
// sheet is designed from the spec (auth.forgotPassword / auth.resetPassword) in C13.
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Text } from '../../../components/primitives/Text';
import { useTheme } from '../../../theme';

export function ForgotPasswordScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  return (
    <View
      testID="forgotPassword.root"
      style={[styles.root, { backgroundColor: theme.colors.bg, padding: theme.space.screenPadding }]}
    >
      <Text variant="bodySmall" color="textMuted" align="center">
        {t('auth.forgotSoon')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
