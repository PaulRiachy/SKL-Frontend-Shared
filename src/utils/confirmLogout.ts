// The native "Log out?" confirmation (ADR-017), shared by the drawer, Settings, Profile and the lock screen.
import { Alert } from 'react-native';
import type { TFunction } from 'i18next';

export function confirmLogout(t: TFunction, onLogout: () => void): void {
  Alert.alert(
    t('drawer.logoutTitle'),
    t('drawer.logoutBody'),
    [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('drawer.logout'), style: 'destructive', onPress: onLogout },
    ],
    { cancelable: true },
  );
}
