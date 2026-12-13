// Blueprint C35 ScoreRing. Grades hero (#14) and the report-card summary (#17); prototype `.donut` @1791.
// A single value against its limit (dataviz "meter"): the ring fills value/20 in the accent, the unfilled
// track is the same hue at low opacity; the centre shows the value (sans, proportional figures) over "/20".
// Beside it: the title, the API's mention as a badge (tone from toneFor20) and the rank chip ONLY when the API
// sent rank and classSize (students: hidden when the setting is off). `chips` adds more (subject count…).
// The whole block is one a11y element: "General average 15.6 out of 20, Very good, rank 4 of 28".
import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../../../i18n/I18nProvider';
import { useTheme } from '../../../theme';
import { formatAverage, mentionKey, type Mention } from '../../../utils/format';
import { toneFor20 } from '../../domain/ExamRow';
import { StatusBadge } from '../../primitives/StatusBadge';
import { Text } from '../../primitives/Text';

const TRACK_OPACITY = 0.16;
/** The value sits in a fixed ring: cap its growth like HeroCard's value (200 % would overflow the 72-px ring). */
const VALUE_MAX_FONT_SCALE = { M: 1.5, S: 1.2 } as const;
const MAX = 20;

export interface ScoreRingProps {
  /** 0–20 as the API sends it; null = no published mark yet ("—", empty ring). */
  value: number | null;
  mention?: Mention | null;
  rank?: number;
  classSize?: number;
  /** Heading beside the ring. Default "General average". */
  title?: string;
  /** Extra chips under the mention (e.g. "8 subjects", "▲ +0.9"). */
  chips?: React.ReactNode;
  /** What the extra chips say: the ring is read as one element. */
  chipsLabel?: string;
  /** M: grades hero · S: report-card summary. */
  size?: 'M' | 'S';
  testID?: string;
}

export function ScoreRing({ value, mention, rank, classSize, title, chips, chipsLabel, size = 'M', testID = 'scoreRing' }: ScoreRingProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { language } = useLanguage();
  const box = size === 'M' ? theme.layout.scoreRing.size : theme.layout.scoreRing.small;
  const stroke = theme.layout.scoreRing.stroke;
  const r = (box - stroke) / 2;
  const circumference = 2 * Math.PI * r;
  const pct = value === null ? 0 : Math.max(0, Math.min(1, value / MAX));
  const shown = value === null ? '—' : formatAverage(value, language);
  const heading = title ?? t('grades.generalAverage');
  const mentionLabel = mention ? t(mentionKey(mention)) : undefined;
  const hasRank = rank != null && classSize != null;
  const rankLabel = hasRank ? t('grades.rankOf', { rank, size: classSize }) : undefined;

  const a11y = [
    value === null ? `${heading}: ${t('grades.noMarkYet')}` : t('grades.ringLabel', { title: heading, value: shown }),
    mentionLabel,
    rankLabel,
    chipsLabel,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <View testID={testID} accessible accessibilityLabel={a11y} style={[styles.row, { gap: theme.space[4] }]}>
      <View style={{ width: box, height: box }}>
        <Svg width={box} height={box}>
          <Circle cx={box / 2} cy={box / 2} r={r} stroke={theme.colors.accent} strokeOpacity={TRACK_OPACITY} strokeWidth={stroke} fill="none" />
          {pct > 0 ? (
            <Circle
              cx={box / 2}
              cy={box / 2}
              r={r}
              stroke={theme.colors.accent}
              strokeWidth={stroke}
              strokeLinecap="round"
              fill="none"
              strokeDasharray={`${circumference * pct} ${circumference}`}
              transform={`rotate(-90 ${box / 2} ${box / 2})`}
            />
          ) : null}
        </Svg>
        <View style={[StyleSheet.absoluteFill, styles.centre]}>
          <Text
            variant={size === 'M' ? 'title1' : 'title2'}
            weight={800}
            testID={`${testID}.value`}
            maxFontSizeMultiplier={VALUE_MAX_FONT_SCALE[size]}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {shown}
          </Text>
          <Text variant="caption" color="textMuted" weight={600} maxFontSizeMultiplier={VALUE_MAX_FONT_SCALE[size]}>
            {t('grades.outOf20Short')}
          </Text>
        </View>
      </View>
      <View style={[styles.side, { gap: theme.space[2] }]}>
        <Text variant={size === 'M' ? 'title2' : 'body'} weight={800}>
          {heading}
        </Text>
        <View style={[styles.chips, { gap: theme.space[2] }]}>
          {mention && value !== null ? (
            <StatusBadge label={mentionLabel ?? ''} tone={toneFor20(value)} size="S" testID={`${testID}.mention`} />
          ) : null}
          {rankLabel ? <StatusBadge label={rankLabel} tone="info" size="S" testID={`${testID}.rank`} /> : null}
          {chips}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  centre: { alignItems: 'center', justifyContent: 'center' },
  side: { flex: 1 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' },
});
