// #33 My profile, parent (spec-screens #33, prototype P `profile` @2899; C24). The `profile` drawer key. Identity
// (GET /me/profile), email, phone and the linked children with their class, then the device preferences, Edit
// profile (#34, phone only), Change password (#36) and Log out. A child's own profile is #40 (C28).
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { Profile } from '../../../api/types/config';
import { useAuth } from '../../../auth/AuthProvider';
import { KeyValueCard, type KeyValueRow } from '../../../components/data-display/KeyValueCard';
import { Screen } from '../../../components/layout/Screen';
import { InitialsAvatar, initialsOf } from '../../../components/navigation/InitialsAvatar';
import { Button } from '../../../components/primitives/Button';
import { Card } from '../../../components/primitives/Card';
import { Text } from '../../../components/primitives/Text';
import { isoLTR } from '../../../i18n/isoLTR';
import { useLanguage } from '../../../i18n/I18nProvider';
import { useTheme } from '../../../theme';
import { confirmLogout } from '../../../utils/confirmLogout';
import { formatPhone } from '../../../utils/phone';
import { useProfile } from '../../config/api';
import { ChangePasswordSheet } from '../../settings/components/ChangePasswordSheet';
import { PreferencesGroup } from '../../settings/components/PreferencesGroup';
import { EditProfileSheet } from '../components/EditProfileSheet';

export function ParentProfileScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const { signOut } = useAuth();
  const profile = useProfile();
  const [sheet, setSheet] = useState<'edit' | 'password' | null>(null);
  const close = () => setSheet(null);
  return (
    <>
      <Screen testID="profile" header={{ title: t('profile.myTitle') }} query={profile} skeleton={{ variant: 'card', count: 3 }}>
        {(p: Profile) => (
          <View style={{ gap: theme.space[5] }}>
            <Identity p={p} />
            <PreferencesGroup testID="profile.preferences" />
            <View style={{ gap: theme.space[3] }}>
              <Button label={t('profile.edit.title')} onPress={() => setSheet('edit')} testID="profile.edit" />
              <Button
                variant="secondary"
                label={t('settings.changePassword')}
                onPress={() => setSheet('password')}
                testID="profile.changePassword"
              />
              <Button variant="destructive" label={t('drawer.logout')} onPress={() => confirmLogout(t, signOut)} testID="profile.logout" />
            </View>
          </View>
        )}
      </Screen>
      <EditProfileSheet visible={sheet === 'edit'} onClose={close} profile={profile.data} />
      <ChangePasswordSheet visible={sheet === 'password'} onClose={close} />
    </>
  );
}

function Identity({ p }: { p: Profile }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { language } = useLanguage();
  const ltr = (s: string) => (language === 'ar' ? isoLTR(s) : s);
  const children = p.children ?? [];

  const contact: KeyValueRow[] = [{ key: 'email', label: t('profile.email'), value: ltr(p.email) }];
  if (p.phone) {
    contact.push({ key: 'phone', label: t('profile.phone'), value: ltr(formatPhone(p.phone)), tabular: true });
  }

  return (
    <>
      <Card testID="profile.hero">
        <View style={[styles.center, { gap: theme.space[2] }]}>
          <InitialsAvatar
            initials={initialsOf(p.fullName)}
            size={theme.layout.profileAvatar}
            bg="accentFill"
            fg="onAccentFill"
            variant="title1"
          />
          <Text variant="title2" weight={800} align="center" accessibilityRole="header">
            {p.displayName}
          </Text>
          <Text variant="bodySmall" color="textMuted" align="center">
            {[t('drawer.parentLine', { count: children.length }), p.schoolName].join(' · ')}
          </Text>
        </View>
      </Card>
      <KeyValueCard rows={contact} testID="profile.contact" />
      {children.length > 0 ? (
        <View style={{ gap: theme.space[2] }}>
          <Text variant="overline" color="textMuted" accessibilityRole="header" style={{ paddingHorizontal: theme.space[1] }}>
            {t('profile.children')}
          </Text>
          <KeyValueCard
            rows={children.map(c => ({ key: c.studentId, label: c.fullName, value: ltr(c.className) }))}
            testID="profile.children"
          />
        </View>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center' },
});
