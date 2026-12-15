// #01 Sign in (spec-screens #01, prototype S `login` @1700). Language chip, cedar brand row, greeting,
// email + password (TextField C14), "Forgot password?" (opens the #02 sheet), Sign in (Button C13), footer.
// - Inline field errors after a submit attempt (email shape, 6+ characters), as in the prototype.
// - Server errors: loginErrorKey (ADR-012/013), wrong role, the traceId for 5xx, "session ended".
// - The emailed reset link lands here with `?email=&token=` and opens the sheet on the reset form.
// "Remember me" is not built: the session is always kept in Keychain (ADR-013, ADR-017).
import React, { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { isAppError } from '../../../api/errors';
import { loginErrorKey } from '../../../auth/loginError';
import { useAuth } from '../../../auth/AuthProvider';
import { Callout } from '../../../components/feedback/Callout';
import { CedarMark } from '../../../components/navigation/CedarMark';
import { LanguageSheet } from '../../../components/overlays/LanguageSheet';
import { useToast } from '../../../components/overlays/Toast';
import { Button } from '../../../components/primitives/Button';
import { IconButton } from '../../../components/primitives/IconButton';
import { Text } from '../../../components/primitives/Text';
import { TextField, type TextFieldHandle } from '../../../components/primitives/TextField';
import { useRole } from '../../../hooks/useRole';
import { useLanguage } from '../../../i18n/I18nProvider';
import { isoLTR } from '../../../i18n/isoLTR';
import { useTheme } from '../../../theme';
import { haptics } from '../../../utils/haptics';
import { ForgotPasswordSheet, type ForgotPasswordMode } from './ForgotPasswordSheet';
import { validateSignIn, type SignInFieldErrors } from './validation';

export type AuthStackParamList = {
  /** `email` + `token` come from the emailed reset link (linking.ts). */
  signIn: { email?: string; token?: string } | undefined;
};


export function SignInScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const { language } = useLanguage();
  const role = useRole();
  const toast = useToast();
  const { state, signIn } = useAuth();
  const route = useRoute<RouteProp<AuthStackParamList, 'signIn'>>();
  const navigation = useNavigation<NativeStackNavigationProp<AuthStackParamList>>();
  const [email, setEmail] = useState('');
  const passwordRef = useRef<TextFieldHandle>(null);
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<SignInFieldErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [traceId, setTraceId] = useState<string | undefined>();
  const [languageOpen, setLanguageOpen] = useState(false);
  const [sheet, setSheet] = useState<ForgotPasswordMode | null>(null);

  const expired = state.status === 'signedOut' && state.reason === 'expired';
  const passwordChanged = state.status === 'signedOut' && state.reason === 'passwordChanged';

  // The emailed reset link: open the reset form once, then clear the params.
  const resetEmail = route.params?.email;
  const resetToken = route.params?.token;
  useEffect(() => {
    if (resetEmail && resetToken) {
      setSheet({ kind: 'reset', email: resetEmail, token: resetToken });
      navigation.setParams({ email: undefined, token: undefined });
    }
  }, [resetEmail, resetToken, navigation]);

  const submit = async () => {
    if (busy) {
      return;
    }
    const errors = validateSignIn(email, password);
    setFieldErrors(errors);
    setError(null);
    setTraceId(undefined);
    if (errors.email || errors.password) {
      haptics.error();
      return;
    }
    setBusy(true);
    const res = await signIn(email.trim(), password);
    if (!res.ok) {
      setBusy(false);
      haptics.error();
      if (res.reason === 'wrongRole') {
        setError(t('auth.wrongRole', { role: t(`auth.roleName.${role}`) }));
      } else {
        setError(t(loginErrorKey(res.error)));
        const status = isAppError(res.error) ? res.error.status ?? 0 : 0;
        setTraceId(status >= 500 && isAppError(res.error) ? res.error.traceId : undefined);
      }
      return;
    }
    // The root navigator swaps to the drawer and this screen unmounts; the toast lives in AppRoot.
    toast.show({ message: t('auth.signedIn'), tone: 'success' });
  };

  return (
    <SafeAreaView style={[styles.grow, { backgroundColor: theme.colors.bg }]}>
      <KeyboardAvoidingView style={styles.grow} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[
            styles.content,
            { padding: theme.space.screenPadding, gap: theme.space[5], maxWidth: theme.layout.maxContentWidth },
          ]}
        >
          <View style={styles.end}>
            <IconButton
              icon="globe"
              label={language.toUpperCase()}
              onPress={() => setLanguageOpen(true)}
              disabled={busy}
              accessibilityLabel={t('auth.language', { language: t(`common.language.${language}`) })}
              testID="signIn.language"
            />
          </View>

          <View style={[styles.row, { gap: theme.space[3] }]}>
            <View
              style={[
                styles.brand,
                {
                  width: theme.layout.brandTile.box,
                  height: theme.layout.brandTile.box,
                  borderRadius: theme.radius.input,
                  backgroundColor: theme.colors.accentFill,
                },
              ]}
            >
              <CedarMark size={theme.layout.brandTile.logo} logo testID="signIn.logo" />
            </View>
            <View style={styles.grow}>
              <Text variant="title1">{t('auth.school')}</Text>
              <Text variant="bodySmall" color="textMuted">
                {t(`auth.portal.${role}`)}
              </Text>
            </View>
          </View>

          <View style={{ gap: theme.space[1] }}>
            <Text variant="title2" accessibilityRole="header">
              {t('auth.greeting', { context: role })}
            </Text>
            <Text variant="bodySmall" color="textMuted">
              {t('auth.subtitle', { context: role })}
            </Text>
          </View>

          {expired ? <Callout tone="warning" title={t('auth.sessionExpired')} announce testID="signIn.expired" /> : null}
          {passwordChanged ? <Callout tone="success" title={t('auth.resetDone')} announce testID="signIn.passwordChanged" /> : null}

          <TextField
            label={t('auth.email')}
            type="email"
            value={email}
            onChange={setEmail}
            placeholder={t('auth.emailPlaceholder', { context: role })}
            error={fieldErrors.email ? t(fieldErrors.email) : undefined}
            textContentType="username"
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => passwordRef.current?.focus()}
            disabled={busy}
            testID="signIn.email"
          />
          <TextField
            ref={passwordRef}
            label={t('auth.password')}
            type="password"
            value={password}
            onChange={setPassword}
            placeholder={t('auth.passwordPlaceholder')}
            error={fieldErrors.password ? t(fieldErrors.password) : undefined}
            returnKeyType="go"
            onSubmitEditing={() => {
              submit();
            }}
            disabled={busy}
            testID="signIn.password"
          />

          <View style={styles.end}>
            <Pressable
              testID="signIn.forgot"
              accessibilityRole="link"
              accessibilityLabel={t('auth.forgot')}
              hitSlop={theme.space[3]}
              disabled={busy}
              onPress={() => setSheet({ kind: 'request', email: email.trim() })}
              style={({ pressed }) => ({ opacity: pressed ? theme.layout.pressedOpacity : 1, paddingVertical: theme.space[1] })}
            >
              <Text variant="bodySmall" weight={700} color="accent">
                {t('auth.forgot')}
              </Text>
            </Pressable>
          </View>

          {error ? (
            <View>
              <Callout announce tone="danger" title={error} text={traceId ? t('common.reference', { traceId: language === 'ar' ? isoLTR(traceId) : traceId }) : undefined} testID="signIn.error" />
            </View>
          ) : null}

          <Button
            label={busy ? t('auth.submitting') : t('auth.submit')}
            accessibilityLabel={t('auth.submit')}
            loading={busy}
            onPress={() => {
              submit();
            }}
            testID="signIn.submit"
          />

          <Text variant="caption" color="textMuted" align="center" testID="signIn.footer">
            {t('auth.footer')}
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>

      <LanguageSheet visible={languageOpen} onClose={() => setLanguageOpen(false)} testID="signIn.languageSheet" />
      <ForgotPasswordSheet
        mode={sheet}
        onClose={() => setSheet(null)}
        onRequestNew={linkEmail => setSheet({ kind: 'request', email: linkEmail })}
        onResetDone={doneEmail => {
          setEmail(doneEmail);
          setPassword('');
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1 },
  content: { width: '100%', alignSelf: 'center' },
  row: { flexDirection: 'row', alignItems: 'center' },
  end: { alignItems: 'flex-end' },
  brand: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
});
