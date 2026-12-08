// Signed-out navigator (ARCHITECTURE §7): #01 Sign in. #02 Forgot/reset password is a sheet over it
// (ForgotPasswordSheet), opened from "Forgot password?" or by the emailed reset link (linking.ts).
import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SignInScreen, type AuthStackParamList } from '../features/auth/screens/SignInScreen';
import { useTheme } from '../theme';

const Stack = createNativeStackNavigator<AuthStackParamList>();

export function AuthStack() {
  const theme = useTheme();
  return (
    <Stack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.colors.bg } }}>
      <Stack.Screen name="signIn" component={SignInScreen} />
    </Stack.Navigator>
  );
}
