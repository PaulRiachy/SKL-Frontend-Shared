// #34 Edit profile (spec-screens #34, prototype S `editProfile` @2144). Only the phone can change, for every
// role; the name and email are shown read-only with a lock ("managed by the school", spec "Decided").
// The number is sent as E.164. 400 shows under the field, anything else in a callout.
import React, { useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { errorMessageKey, isAppError } from '../../../api/errors';
import type { Profile } from '../../../api/types/config';
import { Callout } from '../../../components/feedback/Callout';
import { BottomSheet } from '../../../components/overlays/BottomSheet';
import { useToast } from '../../../components/overlays/Toast';
import { Button } from '../../../components/primitives/Button';
import { Text } from '../../../components/primitives/Text';
import { TextField } from '../../../components/primitives/TextField';
import { isoLTR } from '../../../i18n/isoLTR';
import { useTheme } from '../../../theme';
import { haptics } from '../../../utils/haptics';
import { formatPhone, normalizePhone } from '../../../utils/phone';
import { useUpdateProfile } from '../../config/api';

const EXAMPLE = '+961 70 123 456';

export interface EditProfileSheetProps {
  visible: boolean;
  onClose: () => void;
  profile: Profile | undefined;
}

export function EditProfileSheet({ visible, onClose, profile }: EditProfileSheetProps) {
  const { t } = useTranslation();
  return (
    <BottomSheet visible={visible && !!profile} onClose={onClose} variant="full" title={t('profile.edit.title')} testID="editProfile">
      {visible && profile ? <Form profile={profile} onClose={onClose} /> : null}
    </BottomSheet>
  );
}

function Form({ profile, onClose }: { profile: Profile; onClose: () => void }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const toast = useToast();
  const update = useUpdateProfile();
  const [phone, setPhone] = useState(() => formatPhone(profile.phone ?? ''));
  const [phoneError, setPhoneError] = useState<string | undefined>();
  const [formError, setFormError] = useState<string | null>(null);
  const invalid = () => t('profile.edit.phoneInvalid', { example: isoLTR(EXAMPLE) });

  const submit = async () => {
    if (update.isPending) {
      return;
    }
    setFormError(null);
    const e164 = normalizePhone(phone);
    if (!e164) {
      setPhoneError(invalid());
      haptics.error();
      return;
    }
    setPhoneError(undefined);
    if (e164 !== profile.phone) {
      try {
        await update.mutateAsync({ phone: e164 });
      } catch (e) {
        haptics.error();
        if (isAppError(e) && e.status === 400) {
          setPhoneError(invalid());
        } else {
          setFormError(t(errorMessageKey(e)));
        }
        return;
      }
      haptics.light();
      toast.show({ tone: 'success', message: t('profile.edit.saved') });
    }
    onClose();
  };

  return (
    <View style={{ gap: theme.space[4] }}>
      <TextField label={t('profile.edit.fullName')} value={profile.fullName} onChange={() => {}} readOnly testID="editProfile.name" />
      <TextField label={t('profile.email')} type="email" value={profile.email} onChange={() => {}} readOnly testID="editProfile.email" />
      <Text variant="caption" color="textMuted" testID="editProfile.managed">
        {t('profile.edit.managed')}
      </Text>
      <TextField
        label={t('profile.phone')}
        type="phone"
        value={phone}
        onChange={setPhone}
        placeholder={isoLTR(EXAMPLE)}
        error={phoneError}
        returnKeyType="done"
        onSubmitEditing={() => {
          submit();
        }}
        testID="editProfile.phone"
      />
      {formError ? (
        <View accessibilityLiveRegion="polite">
          <Callout tone="danger" title={formError} testID="editProfile.error" />
        </View>
      ) : null}
      <Button
        label={t('profile.edit.save')}
        loading={update.isPending}
        onPress={() => {
          submit();
        }}
        testID="editProfile.save"
      />
    </View>
  );
}
