// Storybook only (C10): token-based layout helpers for stories, so stories hold no raw sizes or colours.
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme, type Space } from '../theme';

type Gap = Exclude<keyof Space, 'screenPadding' | 'cardPadding'>;

/** A column (or a wrapping row) with a token gap. */
export function Stack({ gap = 4, row = false, children }: { gap?: Gap; row?: boolean; children: React.ReactNode }) {
  const theme = useTheme();
  return <View style={[row ? styles.row : null, { gap: theme.space[gap] }]}>{children}</View>;
}

/** An accent hero surface, for components meant to sit on the accent (inverse button, translucent icons). */
export function AccentPanel({ children }: { children: React.ReactNode }) {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.row,
        { gap: theme.space[3], padding: theme.space[4], borderRadius: theme.radius.card, backgroundColor: theme.colors.accentFill },
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' },
});
