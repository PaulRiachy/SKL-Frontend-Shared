// #35 Settings (spec-screens #35, prototype S `settings` @1898), every role. The identity card opens Edit
// profile (#34). Notifications: the switches of GET /me/preferences (the server's key set decides which rows
// show), saved one by one (optimistic, a failure flips back with a message). Preferences and the biometric
// unlock stay on the device. About: Help (#37), privacy policy (CMS link), version. Log out at the end.
// The identity card and the switches load apart from the rest: a failed request never hides Log out.
import React, { useEffect, useState } from 'react';
import { AppState, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useNavigation, type NavigationProp, type ParamListBase } from '@react-navigation/native';
import { errorMessageKey } from '../../../api/errors';
import { useAuth } from '../../../auth/AuthProvider';
import { ListRow } from '../../../components/data-display/ListRow';
import { SettingsGroup, type SettingsRow } from '../../../components/domain/SettingsGroup';
import { ErrorState } from '../../../components/feedback/ErrorState';
import { Skeleton } from '../../../components/feedback/Skeleton';
import { Screen } from '../../../components/layout/Screen';
import { InitialsAvatar, initialsOf } from '../../../components/navigation/InitialsAvatar';
import { useToast } from '../../../components/overlays/Toast';
import { Button } from '../../../components/primitives/Button';
import { Card } from '../../../components/primitives/Card';
import type { IconName } from '../../../components/primitives/Icon';
import { useAppVersion } from '../../../hooks/useAppVersion';
import { useDelayedFlag } from '../../../hooks/useDelayedFlag';
import { useRole } from '../../../hooks/useRole';
import { isoLTR } from '../../../i18n/isoLTR';
import { useLanguage } from '../../../i18n/I18nProvider';
import { useDrawerKeys } from '../../../navigation/drawerKeys';
import { canUseBiometrics, disableBiometrics, enableBiometrics, isBiometricUnlockOn } from '../../../services/biometrics';
import { openExternal } from '../../../services/openExternal';
import { useTheme } from '../../../theme';
import { confirmLogout } from '../../../utils/confirmLogout';
import { useCmsConfig, usePreferences, useProfile, useUpdatePreferences } from '../../config/api';
import { useStudentHome } from '../../home/api';
import { EditProfileSheet } from '../../profile/components/EditProfileSheet';
import { ChangePasswordSheet } from '../components/ChangePasswordSheet';
import { PreferencesGroup } from '../components/PreferencesGroup';

/** Row order of the prototypes; a role shows the keys its response has. */
const NOTIFY_ROWS: readonly { key: string; icon: IconName }[] = [
  { key: 'push', icon: 'bell' },
  { key: 'email', icon: 'mail' },
  { key: 'attendance', icon: 'user-check' },
  { key: 'grades', icon: 'chart-column' },
  { key: 'homework', icon: 'book-open' },
  { key: 'submissions', icon: 'clipboard-check' },
  { key: 'fees', icon: 'wallet' },
  { key: 'announcements', icon: 'megaphone' },
  { key: 'messages', icon: 'message-circle' },
];

/** `smsAlerts` → "Sms alerts". */
function humanizeKey(key: string): string {
  const spaced = key.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/[_-]+/g, ' ').trim().toLowerCase();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

export function SettingsScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const { language } = useLanguage();
  const role = useRole();
  const toast = useToast();
  const { user, signOut } = useAuth();
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const knownKeys = useDrawerKeys();
  const version = useAppVersion();
  const profile = useProfile();
  const preferences = usePreferences();
  const cms = useCmsConfig(role, language);
  const home = useStudentHome(role === 'student' ? user?.studentId : undefined);
  const [sheet, setSheet] = useState<'edit' | 'password' | null>(null);

  const name = profile.data?.fullName ?? user?.fullName ?? '';
  const ltr = (s: string) => (language === 'ar' ? isoLTR(s) : s);
  // Arabic: both parts are isolated, so a right-to-left mark in front gives the line its direction.
  // Parents: "Parent · email" (prototype P `settings` @2910).
  // Teachers: "Teacher · email"; their profile card is this one (spec #33).
  const roleLine = role === 'parent' ? t('settings.roleParent') : role === 'teacher' ? t('settings.roleTeacher') : home.data?.student.class;
  const line2 = [roleLine, profile.data?.email]
    .filter((s): s is string => !!s)
    .map(ltr)
    .join(' · ')
    .replace(/^(?=.)/, language === 'ar' ? '\u200f' : '');
  const privacy = cms.data?.links.privacyPolicy;

  const about: SettingsRow[] = [];
  if (knownKeys.has('help')) {
    about.push({ kind: 'link', key: 'help', label: t('settings.help'), icon: 'circle-help', onPress: () => navigation.navigate('help') });
  }
  if (privacy) {
    about.push({
      kind: 'link',
      key: 'privacy',
      label: t('settings.privacy'),
      icon: 'shield',
      onPress: () => {
        openExternal(privacy).catch(() => toast.show({ tone: 'error', message: t('settings.linkFailed') }));
      },
    });
  }
  if (version) {
    about.push({ kind: 'info', key: 'version', label: t('settings.version'), icon: 'info', value: ltr(version) });
  }

  return (
    <>
      <Screen
        testID="settings"
        header={{ title: t('settings.title') }}
        onRefresh={() => Promise.all([profile.refetch(), preferences.refetch(), cms.refetch()])}
      >
        <View style={{ gap: theme.space[5] }}>
          <Card style={{ paddingVertical: theme.space[1] }}>
            <ListRow
              testID="settings.identity"
              leading={<InitialsAvatar initials={initialsOf(name)} bg="accentFill" fg="onAccentFill" />}
              title={name}
              subtitle={line2 || undefined}
              chevron={!!profile.data}
              // Parents open My profile (prototype P @2910); the others edit here (#34).
              onPress={profile.data ? (role === 'parent' ? () => navigation.navigate('profile') : () => setSheet('edit')) : undefined}
              accessibilityHint={profile.data ? t(role === 'parent' ? 'settings.openProfileHint' : 'settings.editHint') : undefined}
            />
          </Card>
          {profile.isError && !profile.data ? (
            <ErrorState
              compact
              testID="settings.identityError"
              error={profile.error}
              onRetry={() => {
                profile.refetch();
              }}
              retrying={profile.isFetching}
            />
          ) : null}
          <NotificationSwitches query={preferences} />
          <PreferencesGroup testID="settings.preferences" />
          <SecurityGroup onChangePassword={() => setSheet('password')} />
          {about.length > 0 ? <SettingsGroup label={t('settings.about')} rows={about} testID="settings.about" /> : null}
          <Button variant="destructive" label={t('drawer.logout')} onPress={() => confirmLogout(t, signOut)} testID="settings.logout" />
        </View>
      </Screen>
      <EditProfileSheet visible={sheet === 'edit'} onClose={() => setSheet(null)} profile={profile.data} />
      <ChangePasswordSheet visible={sheet === 'password'} onClose={() => setSheet(null)} />
    </>
  );
}

function NotificationSwitches({ query }: { query: ReturnType<typeof usePreferences> }) {
  const { t } = useTranslation();
  const toast = useToast();
  const update = useUpdatePreferences();
  const notify = query.data?.notify;
  const showSkeleton = useDelayedFlag(query.isPending);

  if (!notify) {
    if (query.isError) {
      return (
        <ErrorState
          compact
          testID="settings.notifyError"
          error={query.error}
          onRetry={() => {
            query.refetch();
          }}
          retrying={query.isFetching}
        />
      );
    }
    return showSkeleton ? <Skeleton variant="list" testID="settings.notifySkeleton" /> : null;
  }
  // The server decides which keys exist: the ones we know keep our order and icon, any other boolean key
  // follows with a generic icon and its own name as the label (until a string is added for it).
  const known = NOTIFY_ROWS.filter(r => typeof notify[r.key] === 'boolean');
  const extra = Object.keys(notify)
    .filter(k => typeof notify[k] === 'boolean' && !NOTIFY_ROWS.some(r => r.key === k))
    .map(k => ({ key: k, icon: 'bell' as IconName }));
  const rows = [...known, ...extra].map((r): SettingsRow => {
    const label = t(`settings.notify.${r.key}`, { defaultValue: humanizeKey(r.key) });
    return {
      kind: 'toggle',
      key: r.key,
      label,
      icon: r.icon,
      value: notify[r.key] === true,
      onChange: async next => {
        await update.mutateAsync({ notify: { [r.key]: next } });
        toast.show({ tone: 'success', message: t(next ? 'settings.turnedOn' : 'settings.turnedOff', { label }) });
      },
      onError: e => toast.show({ tone: 'error', message: t(errorMessageKey(e)) }),
    };
  });
  return rows.length > 0 ? <SettingsGroup label={t('settings.notifications')} rows={rows} testID="settings.notify" /> : null;
}

function SecurityGroup({ onChangePassword }: { onChangePassword: () => void }) {
  const { t } = useTranslation();
  const role = useRole();
  const toast = useToast();
  const [on, setOn] = useState(isBiometricUnlockOn);
  /** null until the phone has answered. */
  const [available, setAvailable] = useState<boolean | null>(null);

  useEffect(() => {
    let live = true;
    const check = () =>
      canUseBiometrics().then(ok => {
        if (live) {
          setAvailable(ok);
        }
      });
    check();
    // Back from the phone's settings, where a fingerprint may have been added.
    const sub = AppState.addEventListener('change', s => {
      if (s === 'active') {
        check();
      }
    });
    return () => {
      live = false;
      sub.remove();
    };
  }, []);

  const change = async (next: boolean) => {
    if (next) {
      const result = await enableBiometrics(role, { title: t('settings.biometricsPrompt'), cancel: t('common.cancel') });
      if (result !== 'ok') {
        throw new Error(result); // the switch flips back
      }
    } else {
      await disableBiometrics(role);
    }
    setOn(next);
    toast.show({ tone: 'success', message: t(next ? 'settings.turnedOn' : 'settings.turnedOff', { label: t('settings.biometrics') }) });
  };

  return (
    <SettingsGroup
      label={t('settings.security')}
      testID="settings.security"
      rows={[
        {
          kind: 'toggle',
          key: 'biometrics',
          label: t('settings.biometrics'),
          hint: t(available === false ? 'settings.biometricsMissing' : 'settings.biometricsHint'),
          icon: 'scan-face',
          value: on,
          // It can still be turned off when the phone's biometrics are gone.
          disabled: !available && !on,
          onChange: change,
          onError: () => toast.show({ tone: 'error', message: t('settings.biometricsFailed') }),
        },
        { kind: 'link', key: 'password', label: t('settings.changePassword'), icon: 'lock', onPress: onChangePassword },
      ]}
    />
  );
}
