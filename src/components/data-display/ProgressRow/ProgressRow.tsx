// Blueprint C37 ProgressRow. Grades "By subject" (#14), prototype `.list-item` @1791: subject chip, name and
// "3 marks" on one line, a progress bar in the subject colour (Blueprint 2.2) under it, and at the end the
// average (one decimal, "—" when none) over the API's mention in its tone (toneFor20). Pressable: opens the
// subject sheet. Read as one button: "Mathematics, 3 marks, 17.9 out of 20, Excellent".
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useLargeText } from '../../../hooks/useLargeText';
import { useLanguage } from '../../../i18n/I18nProvider';
import { subjectColor, useTheme } from '../../../theme';
import { formatAverage, mentionKey, type Mention } from '../../../utils/format';
import { toneFor20 } from '../../domain/ExamRow';
import { ProgressBar } from '../../primitives/ProgressBar';
import { toneColors } from '../../primitives/StatusBadge';
import { SubjectAvatar } from '../../primitives/SubjectAvatar';
import { Text } from '../../primitives/Text';
import { usePressFeedback } from '../../primitives/usePressFeedback';

const MAX = 20;

export interface ProgressRowProps {
  /** Subject code for the chip and the bar colour. */
  code: string;
  /** CMS subject colour (wins over the code's default). */
  color?: string;
  title: string;
  /** "3 marks", "Not counted"… */
  meta?: string;
  /** 0–20; null = no mark yet. */
  value: number | null;
  mention?: Mention | null;
  /** Put `meta` under the title (a long meta would otherwise squeeze the title to "M…"). Default: beside it. */
  stackMeta?: boolean;
  onPress?: () => void;
  accessibilityHint?: string;
  testID?: string;
}

export function ProgressRow({ code, color, title, meta, value, mention, stackMeta = false, onPress, accessibilityHint, testID = 'progressRow' }: ProgressRowProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { language } = useLanguage();
  const pressFeedback = usePressFeedback();
  const large = useLargeText();
  const fill = subjectColor(code, color);
  const shown = value === null ? '—' : formatAverage(value, language);
  const mentionLabel = mention ? t(mentionKey(mention)) : undefined;
  const tone = value === null ? undefined : toneFor20(value);
  const a11y = [
    title,
    meta,
    value === null ? t('grades.noMarkYet') : t('grades.outOf20Value', { value: shown }),
    mentionLabel,
  ]
    .filter(Boolean)
    .join(', ');

  const end = (
    <View style={[large ? styles.under : styles.end, { minWidth: theme.layout.numColumn, columnGap: theme.space[2] }]}>
      <Text variant="title2" weight={800} testID={`${testID}.value`}>
        {shown}
      </Text>
      {mentionLabel ? (
        <Text variant="caption" weight={700} color={tone ? toneColors[tone].fg : 'textMuted'}>
          {mentionLabel}
        </Text>
      ) : null}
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
        { gap: theme.space[3], paddingVertical: theme.space[3], paddingHorizontal: theme.space[4], minHeight: theme.layout.listRowMinHeight },
        onPress ? pressFeedback(pressed) : null,
      ]}
    >
      <SubjectAvatar code={code} color={color} size={32} />
      <View style={[styles.main, { gap: theme.space[2] }]}>
        <View style={large ? null : stackMeta ? { gap: theme.space[1] } : [styles.line, { gap: theme.space[2] }]}>
          <Text variant="body" weight={700} numberOfLines={large ? undefined : 1} style={styles.title}>
            {title}
          </Text>
          {meta ? (
            <Text variant="caption" color="textMuted" numberOfLines={1}>
              {meta}
            </Text>
          ) : null}
        </View>
        <ProgressBar value={value === null ? 0 : value / MAX} rawColor={fill} />
        {large ? end : null}
      </View>
      {large ? null : end}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  main: { flex: 1 },
  line: { flexDirection: 'row', alignItems: 'baseline' },
  title: { flexShrink: 1 },
  end: { alignItems: 'flex-end' },
  under: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' },
});
