// #01 Sign in: working placeholder (C08). The designed screen (Input C14, Button C13, language chip)
// replaces the visuals in C13; the behaviour (useAuth().signIn, errors, wrong role) stays.
import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { isAppError } from '../../../api/errors';
import { loginErrorKey } from '../../../auth/loginError';
import { useAuth } from '../../../auth/AuthProvider';
import { Text } from '../../../components/primitives/Text';
import { useRole } from '../../../hooks/useRole';
import { useTheme } from '../../../theme';

export type AuthStackParamList = {
  signIn: undefined;
  forgotPassword: undefined;
};

export function SignInScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const role = useRole();
  const { state, signIn } = useAuth();
  const navigation = useNavigation<NativeStackNavigationProp<AuthStackParamList>>();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [traceId, setTraceId] = useState<string | undefined>();

  const expired = state.status === 'signedOut' && state.reason === 'expired';

  const submit = async () => {
    if (busy) {
      return;
    }
    if (!email.trim() || !password) {
      setError(t('auth.required'));
      return;
    }
    setBusy(true);
    setError(null);
    setTraceId(undefined);
    const res = await signIn(email, password);
    if (!res.ok) {
      setBusy(false);
      if (res.reason === 'wrongRole') {
        setError(t('auth.wrongRole', { role: t(`auth.roleName.${role}`) }));
      } else {
        setError(t(loginErrorKey(res.error)));
        const status = isAppError(res.error) ? res.error.status ?? 0 : 0;
        setTraceId(status >= 500 && isAppError(res.error) ? res.error.traceId : undefined);
      }
    }
    // On success the root navigator swaps to the drawer and this screen unmounts.
  };

  const input = [
    styles.input,
    theme.type.body,
    {
      minHeight: theme.layout.minTouch,
      borderRadius: theme.radius.input,
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.surface,
      color: theme.colors.text,
      paddingHorizontal: theme.space[3],
    },
  ];

  return (
    <SafeAreaView style={[styles.grow, { backgroundColor: theme.colors.bg }]}>
      <KeyboardAvoidingView style={styles.grow} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ padding: theme.space.screenPadding, gap: theme.space[4] }}
        >
          <View style={{ gap: theme.space[1], marginTop: theme.space[6] }}>
            <Text variant="title1">{t('auth.school')}</Text>
            <Text variant="bodySmall" color="textMuted">
              {t(`auth.portal.${role}`)}
            </Text>
          </View>

          <View style={{ gap: theme.space[1] }}>
            <Text variant="title2">{t('auth.greeting')}</Text>
            <Text variant="bodySmall" color="textMuted">
              {t('auth.subtitle')}
            </Text>
          </View>

          {expired ? (
            <Text testID="signIn.expired" variant="bodySmall" color="warning">
              {t('auth.sessionExpired')}
            </Text>
          ) : null}

          <View style={{ gap: theme.space[1] }}>
            <Text variant="caption" color="textMuted">
              {t('auth.email')}
            </Text>
            <TextInput
              testID="signIn.email"
              accessibilityLabel={t('auth.email')}
              style={input}
              value={email}
              onChangeText={setEmail}
              placeholder={t('auth.emailPlaceholder')}
              placeholderTextColor={theme.colors.textMuted}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              autoComplete="email"
              textContentType="username"
              returnKeyType="next"
              editable={!busy}
            />
          </View>

          <View style={{ gap: theme.space[1] }}>
            <Text variant="caption" color="textMuted">
              {t('auth.password')}
            </Text>
            <TextInput
              testID="signIn.password"
              accessibilityLabel={t('auth.password')}
              style={input}
              value={password}
              onChangeText={setPassword}
              placeholder={t('auth.passwordPlaceholder')}
              placeholderTextColor={theme.colors.textMuted}
              secureTextEntry
              autoCapitalize="none"
              autoComplete="password"
              textContentType="password"
              returnKeyType="go"
              onSubmitEditing={() => {
                submit();
              }}
              editable={!busy}
            />
          </View>

          {error ? (
            <View accessibilityLiveRegion="polite" style={{ gap: theme.space[1] }}>
              <Text testID="signIn.error" variant="bodySmall" color="danger">
                {error}
              </Text>
              {traceId ? (
                <Text variant="caption" color="textMuted">
                  {t('common.reference', { traceId })}
                </Text>
              ) : null}
            </View>
          ) : null}

          <Pressable
            testID="signIn.submit"
            accessibilityRole="button"
            accessibilityLabel={t('auth.submit')}
            accessibilityState={{ busy, disabled: busy }}
            onPress={() => {
              submit();
            }}
            style={({ pressed }) => [
              styles.button,
              {
                minHeight: theme.layout.minTouch,
                borderRadius: theme.radius.button,
                backgroundColor: theme.colors.accent,
                opacity: pressed || busy ? theme.layout.pressedOpacity : 1,
              },
            ]}
          >
            <Text color="onAccent" variant="body">
              {busy ? t('auth.submitting') : t('auth.submit')}
            </Text>
          </Pressable>

          <Pressable
            testID="signIn.forgot"
            accessibilityRole="link"
            accessibilityLabel={t('auth.forgot')}
            hitSlop={theme.space[2]}
            onPress={() => navigation.navigate('forgotPassword')}
            style={styles.center}
          >
            <Text variant="bodySmall" color="accent">
              {t('auth.forgot')}
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1 },
  input: { borderWidth: StyleSheet.hairlineWidth, textAlign: 'auto' },
  button: { alignItems: 'center', justifyContent: 'center' },
  center: { alignSelf: 'center' },
});
