// Blueprint C12 DrawerFooter (Log out). Bottom of the drawer, above the safe area, in danger colour.
// Log out asks for confirmation first. The confirmation is the native Alert (ADR-017): accessible,
// closed by Android back, laid out by the system in RTL. `onLogout` runs only after "Log out" is chosen;
// the caller calls POST /auth/logout and clears local data (AuthProvider.signOut).
import React from 'react';
import { Alert, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../../theme';
import { DrawerItem } from '../DrawerItem';

export interface DrawerFooterProps {
  onLogout: () => void;
  /** Skip the confirmation (tests, stories). Default true. */
  confirm?: boolean;
  testID?: string;
}

export function DrawerFooter({ onLogout, confirm = true, testID = 'drawer.logout' }: DrawerFooterProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();

  const onPress = () => {
    if (!confirm) {
      onLogout();
      return;
    }
    Alert.alert(
      t('drawer.logoutTitle'),
      t('drawer.logoutBody'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        { text: t('drawer.logout'), style: 'destructive', onPress: onLogout },
      ],
      { cancelable: true },
    );
  };

  return (
    <View
      style={{
        borderTopWidth: theme.layout.hairline,
        borderTopColor: theme.colors.border,
        paddingHorizontal: theme.space[3],
        paddingTop: theme.space[2],
        paddingBottom: insets.bottom + theme.space[4],
      }}
    >
      <DrawerItem icon="log-out" label={t('drawer.logout')} destructive onPress={onPress} testID={testID} />
    </View>
  );
}
