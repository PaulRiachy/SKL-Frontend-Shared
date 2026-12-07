// Signed-out navigator (ARCHITECTURE §7): #01 Sign in, #02 Forgot password (a sheet in the design).
import React from 'react';
import { useTranslation } from 'react-i18next';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { ForgotPasswordScreen } from '../features/auth/screens/ForgotPasswordScreen';
import { SignInScreen, type AuthStackParamList } from '../features/auth/screens/SignInScreen';
import { useTheme } from '../theme';

const Stack = createNativeStackNavigator<AuthStackParamList>();

export function AuthStack() {
  const theme = useTheme();
  const { t } = useTranslation();
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: theme.colors.surface },
        headerTintColor: theme.colors.text,
        headerShadowVisible: false,
        contentStyle: { backgroundColor: theme.colors.bg },
      }}
    >
      <Stack.Screen name="signIn" component={SignInScreen} options={{ headerShown: false }} />
      <Stack.Screen
        name="forgotPassword"
        component={ForgotPasswordScreen}
        options={{ title: t('auth.forgotTitle'), presentation: 'modal' }}
      />
    </Stack.Navigator>
  );
}
