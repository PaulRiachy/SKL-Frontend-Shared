// Root (ARCHITECTURE §5, §7): a splash while the session boots (the lock screen when biometric unlock is on), then AuthStack (signed out) or the
// role drawer (signed in). Swapping the screens on auth state is the React Navigation auth flow: the
// signed-in tree unmounts on logout, so nothing of it survives.
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '../auth/AuthProvider';
import { CedarMark } from '../components/navigation/CedarMark';
import { Text } from '../components/primitives/Text';
import { LockScreen } from '../features/auth/screens/LockScreen';
import { useTheme } from '../theme';
import { AuthStack } from './AuthStack';

const Root = createNativeStackNavigator();

function Splash() {
  const theme = useTheme();
  const { t } = useTranslation();
  return (
    // P09: continues the native splash (accent fill, cedar mark), so the hand-over to React is not seen.
    <View testID="splash.root" style={[styles.center, { backgroundColor: theme.colors.accentFill, gap: theme.space[4] }]}>
      <CedarMark logo size={theme.layout.splashMark} />
      <Text variant="title1" color="onAccentFill">
        {t('auth.school')}
      </Text>
    </View>
  );
}

export function RootNavigator({ drawer }: { drawer: React.ComponentType }) {
  const { state } = useAuth();
  if (state.status === 'booting') {
    return <Splash />;
  }
  if (state.status === 'locked') {
    return <LockScreen />;
  }
  return (
    <Root.Navigator screenOptions={{ headerShown: false, animation: 'fade' }}>
      {state.status === 'signedIn' ? (
        <Root.Screen name="app" component={drawer} />
      ) : (
        <Root.Screen name="auth" component={AuthStack} />
      )}
    </Root.Navigator>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
