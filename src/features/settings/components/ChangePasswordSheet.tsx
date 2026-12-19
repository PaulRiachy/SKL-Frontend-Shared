// #36 Change password (spec-screens #36, prototype S `changePassword` @2139): current, new, confirm. The
// confirmation is checked on the phone only. On 204 the server has signed out every device, this one too, so
// the app goes back to sign-in, which says the password changed. The policy (422) is the server's; the phone
// checks the length first (8, the mock's and the error text's rule; the prototype says 6, ADR-029).
import React, { useRef, useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { errorMessageKey, isAppError } from '../../../api/errors';
import { useAuth } from '../../../auth/AuthProvider';
import { Callout } from '../../../components/feedback/Callout';
import { BottomSheet } from '../../../components/overlays/BottomSheet';
import { Button } from '../../../components/primitives/Button';
import { Text } from '../../../components/primitives/Text';
import { TextField, type TextFieldHandle } from '../../../components/primitives/TextField';
import { useTheme } from '../../../theme';
import { haptics } from '../../../utils/haptics';
import { useChangePassword } from '../../auth/api';

export const MIN_NEW_PASSWORD_LENGTH = 8;

export interface ChangePasswordSheetProps {
  visible: boolean;
  onClose: () => void;
}

export function ChangePasswordSheet({ visible, onClose }: ChangePasswordSheetProps) {
  const { t } = useTranslation();
  return (
    <BottomSheet visible={visible} onClose={onClose} variant="full" title={t('settings.changePassword')} testID="password">
      {visible ? <Form /> : null}
    </BottomSheet>
  );
}

interface FieldErrors {
  current?: string;
  next?: string;
  confirm?: string;
}

function Form() {
  const theme = useTheme();
  const { t } = useTranslation();
  const { passwordChanged } = useAuth();
  const change = useChangePassword();
  const nextRef = useRef<TextFieldHandle>(null);
  const confirmRef = useRef<TextFieldHandle>(null);
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);

  const submit = async () => {
    if (change.isPending) {
      return;
    }
    const found: FieldErrors = {};
    if (!current) {
      found.current = t('common.required');
    }
    if (next.length < MIN_NEW_PASSWORD_LENGTH) {
      found.next = t('settings.password.newPlaceholder', { min: MIN_NEW_PASSWORD_LENGTH });
    } else if (next === current) {
      found.next = t('settings.password.sameAsOld');
    }
    if (confirm !== next) {
      found.confirm = t('auth.passwordMismatch');
    }
    setErrors(found);
    setFormError(null);
    if (found.current || found.next || found.confirm) {
      haptics.error();
      return;
    }
    try {
      await change.mutateAsync({ currentPassword: current, newPassword: next });
    } catch (e) {
      haptics.error();
      const message = t(errorMessageKey(e));
      // By status: the spec fixes 400 (wrong current password) and 422 (policy); the codes are our proposal.
      const status = isAppError(e) ? e.status : undefined;
      if (status === 400) {
        setErrors({ current: t('errors.INVALID_CURRENT_PASSWORD') });
      } else if (status === 422) {
        setErrors({ next: t('errors.PASSWORD_POLICY') });
      } else {
        setFormError(message);
      }
      return;
    }
    await passwordChanged();
  };

  return (
    <View style={{ gap: theme.space[4] }}>
      <Text variant="body" color="textMuted">
        {t('settings.password.notice')}
      </Text>
      <TextField
        label={t('settings.password.current')}
        type="password"
        value={current}
        onChange={setCurrent}
        error={errors.current}
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => nextRef.current?.focus()}
        testID="password.current"
      />
      <TextField
        ref={nextRef}
        label={t('settings.password.new')}
        type="password"
        autoComplete="new-password"
        textContentType="newPassword"
        value={next}
        onChange={setNext}
        placeholder={t('settings.password.newPlaceholder', { min: MIN_NEW_PASSWORD_LENGTH })}
        error={errors.next}
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => confirmRef.current?.focus()}
        testID="password.new"
      />
      <TextField
        ref={confirmRef}
        label={t('settings.password.confirm')}
        type="password"
        autoComplete="new-password"
        textContentType="newPassword"
        value={confirm}
        onChange={setConfirm}
        placeholder={t('settings.password.confirmPlaceholder')}
        error={errors.confirm}
        returnKeyType="go"
        onSubmitEditing={() => {
          submit();
        }}
        testID="password.confirm"
      />
      {formError ? (
        <Callout announce tone="danger" title={formError} testID="password.error" />
      ) : null}
      <Button
        label={t('settings.password.submit')}
        loading={change.isPending}
        onPress={() => {
          submit();
        }}
        testID="password.submit"
      />
    </View>
  );
}
