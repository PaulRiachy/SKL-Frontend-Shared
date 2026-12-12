// One FAQ of #37 (prototype `<details class="faq">` P:2866): the question, a chevron that turns when open, the
// answer under it. Several can be open at once. Question and answer are server texts, shown as they are.
import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Icon } from '../../../components/primitives/Icon';
import { Text } from '../../../components/primitives/Text';
import { useTheme } from '../../../theme';

export interface FaqRowProps {
  question: string;
  answer: string;
  divider?: boolean;
  testID?: string;
}

export function FaqRow({ question, answer, divider = false, testID = 'faq' }: FaqRowProps) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <View
      style={divider ? { borderBottomWidth: theme.layout.hairline, borderBottomColor: theme.colors.border } : undefined}
    >
      <Pressable
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={question}
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(v => !v)}
        style={({ pressed }) => [
          styles.row,
          {
            gap: theme.space[3],
            paddingVertical: theme.space[3],
            minHeight: theme.layout.listRowMinHeight,
            opacity: pressed ? theme.layout.pressedOpacity : 1,
          },
        ]}
      >
        <Text variant="body" weight={700} style={styles.grow}>
          {question}
        </Text>
        <View style={open ? styles.flipped : undefined}>
          <Icon name="chevron-down" size={theme.layout.iconButtonIcon} color="accent" />
        </View>
      </Pressable>
      {open ? (
        <View testID={`${testID}.answer`} style={{ paddingBottom: theme.space[4] }}>
          <Text variant="bodySmall" color="textMuted">
            {answer}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  grow: { flex: 1 },
  flipped: { transform: [{ rotate: '180deg' }] },
});
