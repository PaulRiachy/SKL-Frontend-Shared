// Temporary C03 smoke component: proves that `@skl/shared` resolves and hot-reloads in the apps.
// C04 (theme) replaces it. It uses only the platform defaults, so it has no colours or sizes of its own.
import { StyleSheet, Text, View } from 'react-native';

export type SharedHelloProps = {
  /** Which app is rendering it, e.g. "student". */
  role: string;
  /** API mode from the app's .env (react-native-config), e.g. "mock". */
  apiMode?: string;
};

export function SharedHello({ role, apiMode }: SharedHelloProps) {
  const message = `Hello from @skl/shared (${role}${apiMode ? `, ${apiMode}` : ''})`;
  return (
    <View style={styles.container}>
      <Text testID="hello.text" accessibilityLabel={message} accessibilityRole="header">
        {message}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
