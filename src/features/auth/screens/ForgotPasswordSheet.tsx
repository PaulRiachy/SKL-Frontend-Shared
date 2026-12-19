// #02 Forgot / reset password (a sheet over sign-in; spec-screens #02, spec-auth #4 #5).
// - request: email → POST /auth/forgot-password → the same confirmation for known and unknown emails.
// - reset: opened by the emailed link (`<scheme>://reset-password?email=&token=`, linking.ts) →
//   new password + confirmation (checked on the phone) → POST /auth/reset-password → back to sign-in.
// - The backend's email holds only a token (no link, API-DRIFT C47): after a request, "I have a code" opens
//   the reset form with a code field (`token: ''` = the user types or pastes it).
// Errors: 400 INVALID_RESET_TOKEN, 422 PASSWORD_POLICY, 429 RATE_LIMITED via errors.* (never raw codes).
import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { errorMessageKey, isAppError } from '../../../api/errors';
import { Callout } from '../../../components/feedback/Callout';
import { BottomSheet } from '../../../components/overlays/BottomSheet';
import { useToast } from '../../../components/overlays/Toast';
import { Button } from '../../../components/primitives/Button';
import { Text } from '../../../components/primitives/Text';
import { TextField, type TextFieldHandle } from '../../../components/primitives/TextField';
import { useLanguage } from '../../../i18n/I18nProvider';
import { isoLTR } from '../../../i18n/isoLTR';
import { useRole } from '../../../hooks/useRole';
import { useTheme } from '../../../theme';
import { haptics } from '../../../utils/haptics';
import { useForgotPassword, useResetPassword } from '../api';
import { isValidEmail } from './validation';

export type ForgotPasswordMode =
  | { kind: 'request'; email?: string }
  | { kind: 'reset'; email: string; token: string };

export interface ForgotPasswordSheetProps {
  mode: ForgotPasswordMode | null;
  onClose: () => void;
  /** After a successful reset: prefill sign-in with the email. */
  onResetDone?: (email: string) => void;
  /** The emailed link was refused (400): switch the sheet to a new request for this email. */
  onRequestNew?: (email: string) => void;
}

export function ForgotPasswordSheet({ mode, onClose, onResetDone, onRequestNew }: ForgotPasswordSheetProps) {
  const visible = mode !== null;
  const { t } = useTranslation();
  // "I have a code" switches this sheet to the reset form without changing the parent's mode.
  const [codeEmail, setCodeEmail] = useState<string | null>(null);
  useEffect(() => {
    if (mode === null) {
      setCodeEmail(null);
    }
  }, [mode]);
  const effective: ForgotPasswordMode | null =
    mode?.kind === 'request' && codeEmail !== null ? { kind: 'reset', email: codeEmail, token: '' } : mode;
  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      variant="full"
      title={effective?.kind === 'reset' ? t('auth.resetTitle') : t('auth.forgotTitle')}
      testID="forgot"
    >
      {effective?.kind === 'reset' ? (
        <ResetForm email={effective.email} token={effective.token} onDone={onResetDone} onClose={onClose} onRequestNew={onRequestNew} />
      ) : effective ? (
        <RequestForm initialEmail={effective.email ?? ''} onClose={onClose} onHaveCode={setCodeEmail} />
      ) : null}
    </BottomSheet>
  );
}

function RequestForm({
  initialEmail,
  onClose,
  onHaveCode,
}: {
  initialEmail: string;
  onClose: () => void;
  onHaveCode: (email: string) => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const role = useRole();
  const { language } = useLanguage();
  const forgot = useForgotPassword();
  const [email, setEmail] = useState(initialEmail);
  const [fieldError, setFieldError] = useState<string | undefined>();
  const { reset } = forgot;

  useEffect(() => reset, [reset]);

  const submit = () => {
    if (!isValidEmail(email)) {
      setFieldError(t('auth.emailInvalid'));
      haptics.error();
      return;
    }
    setFieldError(undefined);
    forgot.mutate({ email: email.trim(), locale: language });
  };

  const sent = forgot.isSuccess;
  useEffect(() => {
    if (sent) {
      AccessibilityInfo.announceForAccessibility(t('auth.forgotSentTitle'));
    }
  }, [sent, t]);

  if (forgot.isSuccess) {
    return (
      <View style={{ gap: theme.space[4] }} testID="forgot.sent">
        <Text variant="title2" accessibilityRole="header">
          {t('auth.forgotSentTitle')}
        </Text>
        <Text variant="body" color="textMuted">
          {t('auth.forgotSentBody', { email: language === 'ar' ? isoLTR(email.trim()) : email.trim(), minutes: forgot.data.expiresInMinutes })}
        </Text>
        <Button label={t('auth.haveCode')} onPress={() => onHaveCode(email.trim())} testID="forgot.haveCode" />
        <Button variant="secondary" label={t('auth.backToSignIn')} onPress={onClose} testID="forgot.back" />
      </View>
    );
  }

  return (
    <View style={{ gap: theme.space[4] }}>
      <Text variant="body" color="textMuted">
        {t('auth.forgotBody', { context: role })}
      </Text>
      <TextField
        label={t('auth.email')}
        type="email"
        value={email}
        onChange={setEmail}
        placeholder={t('auth.emailPlaceholder', { context: role })}
        error={fieldError}
        returnKeyType="send"
        onSubmitEditing={submit}
        testID="forgot.email"
      />
      {forgot.isError ? (
        <Callout tone="danger" title={t(errorMessageKey(forgot.error))} announce testID="forgot.error" />
      ) : null}
      <Button label={t('auth.forgotSend')} loading={forgot.isPending} onPress={submit} testID="forgot.submit" />
    </View>
  );
}

function ResetForm({
  email,
  token: linkToken,
  onDone,
  onClose,
  onRequestNew,
}: {
  email: string;
  token: string;
  onDone?: (email: string) => void;
  onClose: () => void;
  onRequestNew?: (email: string) => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const toast = useToast();
  const resetPassword = useResetPassword();
  const confirmRef = useRef<TextFieldHandle>(null);
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<{ code?: string; password?: string; confirm?: string }>({});
  const needsCode = linkToken === '';
  const token = needsCode ? code.trim() : linkToken;

  const submit = () => {
    const next = {
      code: token ? undefined : t('auth.codeRequired'),
      password: password ? undefined : t('common.required'),
      confirm: confirm !== password ? t('auth.passwordMismatch') : undefined,
    };
    setErrors(next);
    if (next.code || next.password || next.confirm) {
      haptics.error();
      return;
    }
    resetPassword.mutate(
      { email, token, newPassword: password },
      {
        onSuccess: () => {
          toast.show({ message: t('auth.resetDone'), tone: 'success' });
          onDone?.(email);
          onClose();
        },
        onError: () => haptics.error(),
      },
    );
  };

  return (
    <View style={{ gap: theme.space[4] }}>
      <Text variant="body" color="textMuted">
        {t('auth.resetBody', { email })}
      </Text>
      {needsCode ? (
        <TextField
          label={t('auth.codeLabel')}
          value={code}
          onChange={setCode}
          error={errors.code}
          autoCapitalize="none"
          returnKeyType="next"
          testID="reset.code"
        />
      ) : null}
      <TextField
        label={t('auth.newPassword')}
        type="password"
        autoComplete="new-password"
        textContentType="newPassword"
        value={password}
        onChange={setPassword}
        error={errors.password}
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => confirmRef.current?.focus()}
        testID="reset.password"
      />
      <TextField
        ref={confirmRef}
        label={t('auth.confirmPassword')}
        type="password"
        autoComplete="new-password"
        textContentType="newPassword"
        value={confirm}
        onChange={setConfirm}
        error={errors.confirm}
        returnKeyType="go"
        onSubmitEditing={submit}
        testID="reset.confirm"
      />
      {resetPassword.isError ? (
        <Callout tone="danger" title={t(errorMessageKey(resetPassword.error))} announce testID="reset.error" />
      ) : null}
      {isAppError(resetPassword.error) && resetPassword.error.code === 'INVALID_RESET_TOKEN' && onRequestNew ? (
        <Button variant="secondary" label={t('auth.requestNewLink')} onPress={() => onRequestNew(email)} testID="reset.requestNew" />
      ) : null}
      <Button label={t('auth.resetSubmit')} loading={resetPassword.isPending} onPress={submit} testID="reset.submit" />
    </View>
  );
}
