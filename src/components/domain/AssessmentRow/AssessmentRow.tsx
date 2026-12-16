// Blueprint §1.3 P4 "gradebook table" assessment card (no C-number; C31). Prototype T #51 Assessments tab
// (`gbList('asmts')`): a 40 px tile with the type's first letter on the type colour (assessmentTypeColors), the
// title (700), "{type} · out of {max} · {weight}% weight", and at the end the average "14.3" + "/20" (or "Not
// graded") over a Published (success) / Draft (warning) badge. The whole card is one button. At large text the
// end column moves under the title.
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { AssessmentStatus, AssessmentType } from '../../../api/types/grades';
import { useLargeText } from '../../../hooks/useLargeText';
import { useLanguage } from '../../../i18n/I18nProvider';
import { assessmentTypeColors, useTheme } from '../../../theme';
import { formatAverage, formatNumber } from '../../../utils/format';
import { StatusBadge } from '../../primitives/StatusBadge';
import { SubjectAvatar } from '../../primitives/SubjectAvatar';
import { Text } from '../../primitives/Text';
import { usePressFeedback } from '../../primitives/usePressFeedback';

export interface AssessmentRowProps {
  title: string;
  type: AssessmentType;
  maxScore: number;
  weightPct: number;
  status: AssessmentStatus;
  /** Mean mark /20; null = nobody marked yet. */
  avg: number | null;
  onPress?: () => void;
  accessibilityHint?: string;
  testID?: string;
}

export function AssessmentRow({ title, type, maxScore, weightPct, status, avg, onPress, accessibilityHint, testID = 'assessmentRow' }: AssessmentRowProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { language } = useLanguage();
  const pressFeedback = usePressFeedback();
  const large = useLargeText();
  const meta = t('gradebook.assessmentMeta', {
    type: t(`gradebook.type.${type}`),
    max: formatNumber(maxScore, language),
    weight: formatNumber(weightPct, language),
  });
  const statusLabel = t(status === 'published' ? 'gradebook.published' : 'gradebook.draft');
  const shown = avg === null ? null : formatAverage(avg, language);
  const a11y = [title, meta, shown === null ? t('gradebook.notGraded') : t('gradebook.averageValue', { value: shown }), statusLabel].join(', ');

  const end = (
    <View style={[large ? styles.under : styles.end, { gap: theme.space[1], columnGap: theme.space[2] }]}>
      {shown === null ? (
        <Text variant="caption" color="textMuted" testID={`${testID}.notGraded`}>
          {t('gradebook.notGraded')}
        </Text>
      ) : (
        <Text variant="body" weight={800} testID={`${testID}.avg`}>
          {shown}
          <Text variant="caption" color="textMuted">
            /20
          </Text>
        </Text>
      )}
      <StatusBadge label={statusLabel} tone={status === 'published' ? 'success' : 'warning'} size="S" testID={`${testID}.status`} />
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
        styles.card,
        {
          gap: theme.space[3],
          padding: theme.space[4],
          borderRadius: theme.radius.card,
          backgroundColor: theme.colors.surface,
          borderWidth: theme.layout.hairline,
          borderColor: theme.colors.border,
        },
        onPress ? pressFeedback(pressed) : null,
      ]}
    >
      <SubjectAvatar code={t(`gradebook.typeLetter.${type}`)} color={assessmentTypeColors[type]} size={40} />
      <View style={[styles.main, { gap: theme.space[1] }]}>
        <Text variant="body" weight={700} numberOfLines={large ? undefined : 2}>
          {title}
        </Text>
        <Text variant="caption" color="textMuted">
          {meta}
        </Text>
        {large ? end : null}
      </View>
      {large ? null : end}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center' },
  main: { flex: 1 },
  end: { alignItems: 'flex-end' },
  under: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' },
});
