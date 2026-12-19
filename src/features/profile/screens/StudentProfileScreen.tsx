// #33 Profile, student (spec-screens #33, prototype S `profile` @1819). Opened from the Home identity card; a
// detail of the settings stack. Hero (initials, name, class · number, term average), personal information,
// emergency contacts, preferences, Change password and Log out. Read only: the phone is edited in Settings
// (#34). Every value is the server's. The student's own phone isn't on the prototype's card, but the response
// has it and #34 edits it, so it gets a row.
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { StudentProfile } from '../../../api/types/profiles';
import { useAuth } from '../../../auth/AuthProvider';
import { KeyValueCard, type KeyValueRow } from '../../../components/data-display/KeyValueCard';
import { Screen } from '../../../components/layout/Screen';
import { InitialsAvatar, initialsOf } from '../../../components/navigation/InitialsAvatar';
import { Button } from '../../../components/primitives/Button';
import { Card } from '../../../components/primitives/Card';
import { StatusBadge } from '../../../components/primitives/StatusBadge';
import { Text } from '../../../components/primitives/Text';
import { useRole } from '../../../hooks/useRole';
import { isoLTR } from '../../../i18n/isoLTR';
import { useLanguage } from '../../../i18n/I18nProvider';
import { useTheme } from '../../../theme';
import { confirmLogout } from '../../../utils/confirmLogout';
import { formatAverage, formatNumber } from '../../../utils/format';
import { formatPhone } from '../../../utils/phone';
import { useCmsConfig } from '../../config/api';
import { useStudentHome } from '../../home/api';
import { ChangePasswordSheet } from '../../settings/components/ChangePasswordSheet';
import { PreferencesGroup } from '../../settings/components/PreferencesGroup';
import { useStudentProfile } from '../api';

export function StudentProfileScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { user, signOut } = useAuth();
  const profile = useStudentProfile(user?.studentId, language);
  const [passwordOpen, setPasswordOpen] = useState(false);
  return (
    <>
      <Screen
        testID="profile"
        header={{ title: t('profile.title'), leading: 'back' }}
        query={profile}
        skeleton={{ variant: 'card', count: 3 }}
      >
        {(d: StudentProfile) => (
          <View style={{ gap: theme.space[5] }}>
            <Details d={d} />
            <PreferencesGroup testID="profile.preferences" />
            <View style={{ gap: theme.space[3] }}>
              <Button
                variant="secondary"
                label={t('settings.changePassword')}
                onPress={() => setPasswordOpen(true)}
                testID="profile.changePassword"
              />
              <Button
                variant="destructive"
                label={t('drawer.logout')}
                onPress={() => confirmLogout(t, signOut)}
                testID="profile.logout"
              />
            </View>
          </View>
        )}
      </Screen>
      <ChangePasswordSheet visible={passwordOpen} onClose={() => setPasswordOpen(false)} />
    </>
  );
}

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  const theme = useTheme();
  return (
    <View style={{ gap: theme.space[2] }}>
      <Text variant="overline" color="textMuted" accessibilityRole="header" style={{ paddingHorizontal: theme.space[1] }}>
        {label}
      </Text>
      {children}
    </View>
  );
}

export function Details({ d }: { d: StudentProfile }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { user } = useAuth();
  const role = useRole();
  const academic = useCmsConfig(role, language).data?.academicConfig;
  const term = academic?.terms?.find(x => x.termId === academic.activeTermId)?.label;
  // The hero has the short class ("EB9 B"); `d.class` is the long server label ("EB9 B · Brevet class").
  const shortClass = useStudentHome(user?.studentId).data?.student.class ?? d.class;
  const ltr = (s: string) => (language === 'ar' ? isoLTR(s) : s);
  const average = d.termAverage == null ? null : ltr(`${formatAverage(d.termAverage, language)}/20`);

  const personal: KeyValueRow[] = [
    { key: 'class', label: t('profile.class'), value: d.class },
    { key: 'homeroom', label: t('profile.homeroom'), value: d.homeroom },
  ];
  if (d.attendanceRate != null) {
    personal.push({ key: 'attendance', label: t('profile.attendance'), value: ltr(`${formatNumber(d.attendanceRate, language)}%`), tabular: true });
  }
  if (d.officialExam) {
    personal.push({ key: 'exam', label: t('profile.officialExam'), value: d.officialExam });
  }
  personal.push({ key: 'email', label: t('profile.email'), value: ltr(d.email) });
  if (d.phone) {
    personal.push({ key: 'phone', label: t('profile.phone'), value: ltr(formatPhone(d.phone)), tabular: true });
  }

  const contactList = d.contacts ?? [];
  const contacts: KeyValueRow[] = contactList.flatMap((c, i) => [
    { key: `contact.${i}`, label: c.relationship, value: c.fullName },
    {
      key: `contact.${i}.phone`,
      label: t('profile.contactPhone', { relationship: c.relationship }),
      value: ltr(formatPhone(c.phone)),
      tabular: true,
    },
  ]);
  if (d.address) {
    contacts.push({ key: 'address', label: t('profile.address'), value: d.address });
  }

  return (
    <>
      <Card testID="profile.hero">
        <View style={[styles.center, { gap: theme.space[2] }]}>
          <InitialsAvatar
            initials={initialsOf(d.fullName)}
            size={theme.layout.profileAvatar}
            bg="accentFill"
            fg="onAccentFill"
            variant="title1"
          />
          <Text variant="title2" weight={800} align="center" accessibilityRole="header">
            {d.fullName}
          </Text>
          <Text variant="bodySmall" color="textMuted" align="center">
            {t('profile.classAndNumber', { class: ltr(shortClass), number: ltr(d.studentNo) })}
          </Text>
          {average ? (
            <View style={styles.badge}>
              <StatusBadge
                label={term ? t('profile.average', { value: average, term }) : t('profile.averageNoTerm', { value: average })}
                tone="info"
                wrap
                testID="profile.average"
              />
            </View>
          ) : null}
        </View>
      </Card>
      <Group label={t('profile.personal')}>
        <KeyValueCard rows={personal} testID="profile.personal" />
      </Group>
      <Group label={t('profile.contacts')}>
        {contacts.length > 0 ? <KeyValueCard rows={contacts} testID="profile.contacts" /> : null}
        {contactList.length === 0 ? (
          <Text variant="bodySmall" color="textMuted" testID="profile.noContacts">
            {t('profile.noContacts')}
          </Text>
        ) : null}
      </Group>
    </>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center' },
  badge: { flexDirection: 'row' },
});
