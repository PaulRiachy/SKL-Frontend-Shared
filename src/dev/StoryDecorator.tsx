// Storybook mode (C09): the global decorator every app's .rnstorybook/preview.tsx uses.
// Wraps each story in the app providers (I18n → Role → Theme → QueryClient → BottomSheetModal) and pins
// a bar with Light/Dark and EN/FR/AR. Arabic goes through the real setLanguage → rtl.ts path, so RTL is
// the native I18nManager direction (the app restarts once, back into Storybook), not a faked style.
// Dev-only: the labels are not translated. The appearance/language choice is the device pref (MMKV),
// so it carries over to the app, like a change in Settings would.
import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import { QueryClientProvider } from '@tanstack/react-query';
import { createQueryClient } from '../api/queryClient';
import { Text } from '../components/primitives/Text';
import { ToastProvider } from '../components/overlays/Toast';
import { RoleProvider } from '../hooks/useRole';
import { I18nProvider, useLanguage } from '../i18n/I18nProvider';
import { LANGUAGES } from '../i18n/languages';
import { ThemeProvider, useTheme, type Role } from '../theme';

type StoryComponent = React.ComponentType;

function Segment({ label, selected, onPress, testID }: { label: string; selected: boolean; onPress: () => void; testID: string }) {
  const theme = useTheme();
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={onPress}
      hitSlop={theme.space[1]}
      style={{
        ...styles.segment,
        minHeight: theme.layout.minTouch,
        paddingHorizontal: theme.space[3],
        borderRadius: theme.radius.pill,
        backgroundColor: selected ? theme.colors.accentSoft : theme.colors.surface,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: selected ? theme.colors.accent : theme.colors.border,
      }}
    >
      <Text variant="caption" color={selected ? 'accent' : 'textMuted'}>
        {label}
      </Text>
    </Pressable>
  );
}

function StoryFrame({ children }: { children: React.ReactNode }) {
  const theme = useTheme();
  const { language, setLanguage } = useLanguage();
  return (
    <View style={[styles.fill, { backgroundColor: theme.colors.bg }]}>
      <View
        style={[
          styles.bar,
          { gap: theme.space[2], padding: theme.space[2], borderBottomColor: theme.colors.border, backgroundColor: theme.colors.surface },
        ]}
      >
        <Segment testID="story.light" label="Light" selected={!theme.isDark} onPress={() => theme.setAppearance('light')} />
        <Segment testID="story.dark" label="Dark" selected={theme.isDark} onPress={() => theme.setAppearance('dark')} />
        <View style={{ width: theme.space[2] }} />
        {LANGUAGES.map(lang => (
          <Segment
            key={lang}
            testID={`story.lang.${lang}`}
            label={lang.toUpperCase()}
            selected={language === lang}
            onPress={() => {
              setLanguage(lang);
            }}
          />
        ))}
      </View>
      <ScrollView contentContainerStyle={{ padding: theme.space[4], gap: theme.space[3] }}>{children}</ScrollView>
    </View>
  );
}

/** `decorators: [createStoryDecorator(APP_ROLE)]` in .rnstorybook/preview.tsx. */
export function createStoryDecorator(role: Role) {
  const queryClient = createQueryClient();
  return function SklStoryDecorator(Story: StoryComponent) {
    return <SklStoryProviders role={role} queryClient={queryClient} Story={Story} />;
  };
}

function SklStoryProviders({
  role,
  queryClient,
  Story,
}: {
  role: Role;
  queryClient: ReturnType<typeof createQueryClient>;
  Story: StoryComponent;
}) {
  return (
    <SafeAreaProvider>
      <I18nProvider>
        <RoleProvider role={role}>
          <ThemeProvider role={role}>
            <QueryClientProvider client={queryClient}>
              <ToastProvider>
                <BottomSheetModalProvider>
                  <StoryFrame>
                    <Story />
                  </StoryFrame>
                </BottomSheetModalProvider>
              </ToastProvider>
            </QueryClientProvider>
          </ThemeProvider>
        </RoleProvider>
      </I18nProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  segment: { justifyContent: 'center' },
  bar: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', borderBottomWidth: StyleSheet.hairlineWidth },
});
