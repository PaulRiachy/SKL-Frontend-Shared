// Blueprint §1.3 P4 "gradebook table" row (no C-number; C31). Prototype T `.list-item` on #51 Students and #54
// Assessment detail: 36 px initials avatar, the name (600), and at the end either the term average "17.1" + "/20"
// over the API's mention (tone = toneFor20; a grey "—" before any published mark), or a `trailing` element (the
// ScorePill on #54). The whole row is the button and reads as one: "Aya Hassan, 17.1 out of 20, Excellent".
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useLargeText } from '../../../hooks/useLargeText';
import { useLanguage } from '../../../i18n/I18nProvider';
import { useTheme } from '../../../theme';
import { formatAverage, mentionKey, type Mention } from '../../../utils/format';
import { InitialsAvatar, initialsOf } from '../../navigation/InitialsAvatar';
import { StatusBadge } from '../../primitives/StatusBadge';
import { Text } from '../../primitives/Text';
import { usePressFeedback } from '../../primitives/usePressFeedback';
import { toneFor20 } from '../ExamRow';

export interface StudentAverageRowProps {
  fullName: string;
  /** Term average /20; null = no published mark yet. Ignored when `trailing` is given. */
  average?: number | null;
  mention?: Mention | null;
  /** Replaces the average (the #54 ScorePill). */
  trailing?: React.ReactNode;
  /** What the trailing element says (scoreLabel()). */
  trailingLabel?: string;
  onPress?: () => void;
  accessibilityHint?: string;
  testID?: string;
}

export function StudentAverageRow({
  fullName,
  average = null,
  mention = null,
  trailing,
  trailingLabel,
  onPress,
  accessibilityHint,
  testID = 'studentAverageRow',
}: StudentAverageRowProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { language } = useLanguage();
  const pressFeedback = usePressFeedback();
  const large = useLargeText();
  const shown = average === null ? null : formatAverage(average, language);
  const mentionLabel = mention ? t(mentionKey(mention)) : undefined;
  const a11y = trailing
    ? [fullName, trailingLabel].filter(Boolean).join(', ')
    : [fullName, shown === null ? t('grades.noMarkYet') : t('grades.outOf20Value', { value: shown }), mentionLabel].filter(Boolean).join(', ');

  const end = trailing ?? (
    <View style={[large ? styles.under : styles.end, { gap: theme.space[1], columnGap: theme.space[2] }]}>
      {shown === null ? (
        <StatusBadge label="—" tone="neutral" size="S" testID={`${testID}.none`} />
      ) : (
        <>
          <Text variant="body" weight={800} testID={`${testID}.value`}>
            {shown}
            <Text variant="caption" color="textMuted">
              /20
            </Text>
          </Text>
          {mentionLabel ? <StatusBadge label={mentionLabel} tone={toneFor20(average as number)} size="S" /> : null}
        </>
      )}
    </View>
  );

  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={a11y}
      accessibilityHint={accessibilityHint}
      style={({ pressed }) => [
        styles.row,
        large && !trailing ? styles.wrap : null,
        { gap: theme.space[3], paddingVertical: theme.space[2], minHeight: theme.layout.listRowMinHeight },
        onPress ? pressFeedback(pressed) : null,
      ]}
    >
      <View style={[styles.who, { gap: theme.space[3] }]}>
        <InitialsAvatar initials={initialsOf(fullName)} size={theme.layout.avatar[40]} bg="accentSoft" fg="accent" />
        <Text variant="body" weight={600} numberOfLines={large ? undefined : 2} style={styles.name}>
          {fullName}
        </Text>
      </View>
      <View style={styles.trailing}>{end}</View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  wrap: { flexWrap: 'wrap' },
  who: { flexDirection: 'row', alignItems: 'center', flexGrow: 1, flexShrink: 1 },
  name: { flexShrink: 1 },
  trailing: { marginStart: 'auto' },
  end: { alignItems: 'flex-end' },
  under: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' },
});
