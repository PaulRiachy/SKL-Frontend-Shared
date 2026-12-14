// Blueprint C36 BarChart. Grades "Progress" card (#14), prototype @1791: one series, the general average per
// term, oldest → newest along the reading direction (RTL mirrors it), the latest bar highlighted.
// Dataviz rules (C17, ADR-023): one hue (the role accent); emphasis = the last bar in full accent, past bars
// the same hue faded; bars capped at 24, 4-px rounded data end, square on a 1-px solid baseline; the scale
// starts at 10 (the pass mark) like the prototype, with a minimum visible height. The faded bars are below 3:1
// on the surface (validator WARN), so every bar carries a visible text label ("EB8 T1" + "13.6") in text
// tokens; the whole chart is one a11y element that reads every point. One point = no chart (a short note).
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useCopyContext } from '../../../hooks/useRole';
import { useLanguage } from '../../../i18n/I18nProvider';
import { isoLTR } from '../../../i18n/isoLTR';
import { useTheme } from '../../../theme';
import { formatAverage } from '../../../utils/format';
import { StatusBadge } from '../../primitives/StatusBadge';
import { Text } from '../../primitives/Text';

const PAST_OPACITY = 0.45;
/** "trimestre" under a quarter-width bar breaks mid-word above this; the chart's own label reads every point. */
const LABEL_MAX_FONT_SCALE = 1.3;

export interface BarChartPoint {
  label: string;
  value: number;
}

export interface BarChartProps {
  points: BarChartPoint[];
  /** Change of the last point vs the one before (API `deltaFromLastTerm`); null/undefined hides the chip. */
  delta?: number | null;
  /** Card heading. Default "Progress". */
  title?: string;
  testID?: string;
}

export function BarChart({ points, delta, title, testID = 'barChart' }: BarChartProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const copy = useCopyContext();
  const { language } = useLanguage();
  const { plotHeight, barMaxWidth, barRadius, minBarPct, scaleMin, scaleMax } = theme.layout.barChart;
  const heading = title ?? t('grades.progress');

  const height = (v: number) => {
    const pct = Math.max(minBarPct, Math.min(1, (v - scaleMin) / (scaleMax - scaleMin)));
    return Math.round(pct * plotHeight);
  };
  const signed = (d: number) => `${d > 0 ? '+' : d < 0 ? '−' : '±'}${formatAverage(Math.abs(d), language)}`;
  const deltaLabel =
    delta === null || delta === undefined
      ? undefined
      : t('grades.deltaVsLast', { delta: language === 'ar' ? isoLTR(signed(delta)) : signed(delta) });
  const a11y = [
    heading,
    deltaLabel,
    points.map(p => `${p.label} ${formatAverage(p.value, language)}`).join(', '),
  ]
    .filter(Boolean)
    .join('. ');

  return (
    <View testID={testID} accessible accessibilityLabel={a11y} style={{ gap: theme.space[3] }}>
      <View style={[styles.header, { gap: theme.space[2] }]}>
        <Text variant="overline" color="textMuted">
          {heading}
        </Text>
        {deltaLabel ? (
          <StatusBadge wrap label={deltaLabel} tone={delta! >= 0 ? 'success' : 'warning'} size="S" testID={`${testID}.delta`} />
        ) : null}
      </View>
      {points.length < 2 ? (
        <Text variant="bodySmall" color="textMuted" testID={`${testID}.single`}>
          {t('grades.firstTermOnly', copy)}
        </Text>
      ) : (
        <View>
          <View
            style={[
              styles.plot,
              { height: plotHeight, gap: theme.space[1], borderBottomWidth: theme.layout.hairline, borderBottomColor: theme.colors.border },
            ]}
          >
            {points.map((p, i) => {
              const last = i === points.length - 1;
              return (
                <View key={`${p.label}-${i}`} style={styles.slot}>
                  <View
                    testID={`${testID}.bar.${i}`}
                    style={[
                      last ? null : styles.past,
                      {
                      width: barMaxWidth,
                      height: height(p.value),
                      backgroundColor: theme.colors.accent,
                      borderTopStartRadius: barRadius,
                      borderTopEndRadius: barRadius,
                      },
                    ]}
                  />
                </View>
              );
            })}
          </View>
          <View style={[styles.labels, { gap: theme.space[1], paddingTop: theme.space[2] }]}>
            {points.map((p, i) => {
              const last = i === points.length - 1;
              return (
                <View key={`${p.label}-${i}`} style={styles.slot}>
                  <Text variant="caption" color={last ? 'text' : 'textMuted'} weight={last ? 700 : 500} align="center" maxFontSizeMultiplier={LABEL_MAX_FONT_SCALE}>
                    {p.label}
                  </Text>
                  <Text variant="caption" color="text" weight={700} tabular>
                    {formatAverage(p.value, language)}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' },
  plot: { flexDirection: 'row', alignItems: 'flex-end' },
  labels: { flexDirection: 'row' },
  slot: { flex: 1, alignItems: 'center' },
  past: { opacity: PAST_OPACITY },
});
