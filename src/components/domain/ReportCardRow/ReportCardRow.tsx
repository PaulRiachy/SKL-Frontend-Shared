// Blueprint C54 ReportCardRow. Report cards list (#16), prototype @1847: a document icon, "3rd term · 2025–2026",
// then "Rank 6 / 27 · Conduct Very good" (the rank part only when the API sent it), and at the end the average
// "14.7/20" over the API's mention badge (tone from toneFor20). Parents also see "Acknowledged" or "Signature needed" (C24).
// Pressable (opens #17). Read as one button.
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useLargeText } from '../../../hooks/useLargeText';
import { isoLTR } from '../../../i18n/isoLTR';
import { useLanguage } from '../../../i18n/I18nProvider';
import { useTheme } from '../../../theme';
import { formatAverage, mentionKey, type Mention } from '../../../utils/format';
import { Icon } from '../../primitives/Icon';
import { StatusBadge } from '../../primitives/StatusBadge';
import { Text } from '../../primitives/Text';
import { usePressFeedback } from '../../primitives/usePressFeedback';
import { toneFor20 } from '../ExamRow';

export interface ReportCardRowProps {
  term: string;
  year: string;
  average?: number | null;
  mention?: Mention | null;
  /** Free text from the school, shown as sent. */
  conduct?: string | null;
  rank?: number;
  classSize?: number;
  /** Parents only: "Acknowledged" or "Signature needed". Undefined: no badge. */
  acknowledged?: boolean;
  onPress?: () => void;
  testID?: string;
}

export function ReportCardRow({ term, year, average, mention, conduct, rank, classSize, acknowledged, onPress, testID = 'reportCardRow' }: ReportCardRowProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { language } = useLanguage();
  const pressFeedback = usePressFeedback();
  const large = useLargeText();
  const title = `${term} · ${language === 'ar' ? isoLTR(year) : year}`;
  const rankLabel = rank != null && classSize != null ? t('grades.rankOf', { rank, size: classSize }) : undefined;
  const meta = [rankLabel, conduct ? t('reportCards.conductValue', { value: conduct }) : undefined].filter(Boolean).join(' · ');
  const avg = average == null ? undefined : formatAverage(average, language);
  const mark = avg === undefined ? '–' : language === 'ar' ? isoLTR(`${avg}/20`) : `${avg}/20`;
  const mentionLabel = mention ? t(mentionKey(mention)) : undefined;
  const ackLabel = acknowledged === undefined ? undefined : t(acknowledged ? 'reportCards.acknowledged' : 'reportCards.toAcknowledge');
  const a11y = [title, meta, avg === undefined ? undefined : t('grades.outOf20Value', { value: avg }), mentionLabel, ackLabel]
    .filter(Boolean)
    .join(', ');

  const end = (
    <View style={[large ? styles.under : styles.end, { gap: large ? theme.space[2] : theme.space[1] }]}>
      <Text variant="body" weight={800} tabular testID={`${testID}.average`}>
        {mark}
      </Text>
      {mentionLabel && average != null ? (
        <StatusBadge label={mentionLabel} tone={toneFor20(average)} size="S" testID={`${testID}.mention`} />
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
      accessibilityHint={onPress ? t('reportCards.openHint') : undefined}
      style={({ pressed }) => [
        styles.row,
        { gap: theme.space[3], paddingVertical: theme.space[3], paddingHorizontal: theme.space[4], minHeight: theme.layout.listRowMinHeight },
        onPress ? pressFeedback(pressed) : null,
      ]}
    >
      <View
        style={[
          styles.icon,
          { width: theme.layout.listIcon, height: theme.layout.listIcon, borderRadius: theme.radius.input, backgroundColor: theme.colors.accentSoft },
        ]}
      >
        <Icon name="file-text" color="accent" size={theme.layout.iconButtonIcon} />
      </View>
      <View style={[styles.main, { gap: theme.space[1] }]}>
        <Text variant="body" weight={700}>
          {title}
        </Text>
        <Text variant="bodySmall" color="textMuted">
          {meta}
        </Text>
        {ackLabel ? (
          <View style={styles.badgeRow}>
            <StatusBadge label={ackLabel} tone={acknowledged ? 'success' : 'warning'} size="S" testID={`${testID}.${acknowledged ? 'acknowledged' : 'toAcknowledge'}`} />
          </View>
        ) : null}
        {large ? end : null}
      </View>
      {large ? null : end}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  icon: { alignItems: 'center', justifyContent: 'center' },
  main: { flex: 1 },
  badgeRow: { flexDirection: 'row' },
  end: { alignItems: 'flex-end' },
  under: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' },
});
