// Blueprint §1.3 P4 "score entry" (no C-number; C31). Prototype T `.score-pill` on #54 Assessment detail: the raw
// score on its tone (mark /20 ≥ 12 success, ≥ 10 warning, else danger: the prototype's `gTag` = toneFor20), "–" on
// a neutral fill when not marked, "Abs." when absent (absent ≠ 0, spec #55). Visual only: the row around it is the
// touch target (StudentAverageRow), so the pill is hidden from screen readers and `scoreLabel()` gives the row
// its words ("17.5 out of 20", "Not marked", "Absent").
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import type { Language } from '../../../i18n/languages';
import { useLanguage } from '../../../i18n/I18nProvider';
import { useTheme } from '../../../theme';
import { formatNumber } from '../../../utils/format';
import { toneColors } from '../../primitives/StatusBadge';
import { Text } from '../../primitives/Text';
import { toneFor20 } from '../ExamRow';

export interface ScorePillProps {
  /** Raw points; null = not marked. */
  score?: number | null;
  maxScore: number;
  isAbsent?: boolean;
  testID?: string;
}

/** What a screen reader says for a score (the row reads it). */
export function scoreLabel(t: TFunction, language: Language, score: number | null | undefined, maxScore: number, isAbsent = false): string {
  if (isAbsent) {
    return t('gradebook.absent');
  }
  if (score == null) {
    return t('gradebook.notMarked');
  }
  return t('gradebook.scoreOutOf', { score: formatNumber(score, language), max: formatNumber(maxScore, language) });
}

export function ScorePill({ score, maxScore, isAbsent = false, testID = 'scorePill' }: ScorePillProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { language } = useLanguage();
  const tone = isAbsent || score == null || maxScore <= 0 ? null : toneFor20((score / maxScore) * 20);
  const colors = tone ? toneColors[tone] : { bg: 'neutralSoft' as const, fg: isAbsent ? ('neutralOn' as const) : ('textMuted' as const) };
  const label = isAbsent ? t('gradebook.absentShort') : score == null ? '–' : formatNumber(score, language);

  return (
    <View
      testID={testID}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={[
        styles.pill,
        {
          minHeight: theme.layout.scorePill.height,
          minWidth: theme.layout.scorePill.minWidth,
          paddingHorizontal: theme.space[3],
          borderRadius: theme.radius.pill,
          backgroundColor: theme.colors[colors.bg],
        },
      ]}
    >
      <Text variant="body" weight={800} color={colors.fg} numberOfLines={1} testID={`${testID}.value`}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: { alignItems: 'center', justifyContent: 'center' },
});
