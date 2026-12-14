// Blueprint C53 FeedbackBlock. Marked homework (#12 card, #13 sheet), conduct note detail.
// Prototype `.fb` @199: a quote on the soft background with a 3 px accent bar on the start side (left in
// LTR, right in RTL, blueprint 2.6). `variant="card"` puts "Feedback · Ms. Khoury" above the text (list
// card); `variant="sheet"` puts "— Ms. Khoury" under it (homework sheet). Read as one element.
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../../theme';
import { Text } from '../../primitives/Text';

export interface FeedbackBlockProps {
  /** Who wrote it ("Ms. Khoury"), as the server sends it. */
  author?: string;
  text: string;
  variant?: 'card' | 'sheet';
  /** Truncate the text (list cards). */
  numberOfLines?: number;
  /** Default "Feedback · author: text". For a quote that isn't homework feedback (#21). */
  accessibilityLabel?: string;
  testID?: string;
}

export function FeedbackBlock({ author, text, variant = 'card', numberOfLines, accessibilityLabel, testID = 'feedbackBlock' }: FeedbackBlockProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const label = author ? t('homework.feedbackBy', { author }) : t('homework.feedback');
  return (
    <View
      testID={testID}
      accessible
      accessibilityLabel={accessibilityLabel ?? `${label}: ${text}`}
      style={[
        styles.box,
        {
          gap: theme.space[1],
          paddingVertical: theme.space[2],
          paddingHorizontal: theme.space[3],
          borderRadius: theme.radius.input,
          backgroundColor: theme.colors.bg,
          borderStartWidth: theme.layout.statusBar,
          borderStartColor: theme.colors.accent,
        },
      ]}
    >
      {variant === 'card' ? (
        <Text variant="overline" color="textMuted">
          {label}
        </Text>
      ) : null}
      <Text variant="bodySmall" numberOfLines={numberOfLines}>
        {text}
      </Text>
      {variant === 'sheet' && author ? (
        <Text variant="caption" color="textMuted">
          {t('homework.signedBy', { author })}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignSelf: 'stretch' },
});
