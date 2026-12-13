// Blueprint C34 HeroCard. Next exam, outstanding balance, attendance rate, conduct grade.
// Prototype (S:1835, S:1949): accent card (radius 20, padding 16, onAccent text). Start side: caps eyebrow,
// title 19/800, caption. End side: a big value (32/800) with a small caption. Optional inverse button
// (full width) and stat chips under the card (status tags). Loading: bones after 300 ms.
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../../theme';
import { useLargeText } from '../../../hooks/useLargeText';
import { useDelayedFlag } from '../../../hooks/useDelayedFlag';
import { SkeletonBone } from '../../feedback/Skeleton';
import { Button } from '../../primitives/Button';
import { StatusBadge, type StatusTone } from '../../primitives/StatusBadge';
import { Text } from '../../primitives/Text';

/** The 32 pt value sits beside the title: let it grow to 1.5×, not 2×, so the title keeps its room. */
const VALUE_MAX_FONT_SCALE = 1.5;

export interface HeroCardChip {
  key: string;
  label: string;
  tone: StatusTone;
}

export interface HeroCardProps {
  eyebrow: string;
  title?: string;
  /** Line under the title ("Tue 24 Nov · 08:00–10:00 · Room 12"). */
  caption?: string;
  value?: string | number;
  /** Under the value. Alone (exam day: "today") it takes the value's place. */
  valueCaption?: string;
  action?: { label: string; onPress: () => void; testID?: string };
  chips?: HeroCardChip[];
  loading?: boolean;
  testID?: string;
}

export function HeroCard({ eyebrow, title, caption, value, valueCaption, action, chips, loading = false, testID = 'heroCard' }: HeroCardProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const showBones = useDelayedFlag(loading);
  const large = useLargeText();
  const card = {
    padding: theme.space.cardPadding,
    borderRadius: theme.radius.card,
    backgroundColor: theme.colors.accentFill,
    gap: theme.space[4],
  };

  if (loading) {
    return (
      <View
        testID={`${testID}.loading`}
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel={t('common.loading')}
        accessibilityState={{ busy: true }}
        style={[card, { minHeight: theme.layout.skeleton.card }]}
      >
        {showBones ? (
          <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={{ gap: theme.space[2] }}>
            <SkeletonBone height={theme.layout.skeleton.line} width={theme.layout.skeleton.shortLine} onAccent />
            <SkeletonBone height={theme.space[5]} onAccent />
            <SkeletonBone height={theme.layout.skeleton.line} width={theme.layout.skeleton.shortLine} onAccent />
          </View>
        ) : null}
      </View>
    );
  }

  const hasValue = value !== undefined && value !== null && value !== '';
  const summary = [eyebrow, title, caption, hasValue ? `${value}${valueCaption ? ` ${valueCaption}` : ''}` : valueCaption]
    .filter(Boolean)
    .join(', ');

  return (
    <View testID={testID} style={{ gap: theme.space[3] }}>
      <View style={card}>
        <View accessible accessibilityLabel={summary} style={[large ? styles.stacked : styles.row, { gap: theme.space[3] }]}>
          <View style={large ? null : styles.grow}>
            <Text variant="overline" color="onAccentFill">
              {eyebrow}
            </Text>
            {title ? (
              <Text variant="title2" weight={800} color="onAccentFill" style={{ marginTop: theme.space[1] }}>
                {title}
              </Text>
            ) : null}
            {caption ? (
              <Text variant="caption" color="onAccentFill">
                {caption}
              </Text>
            ) : null}
          </View>
          {hasValue ? (
            <View style={large ? null : styles.end}>
              <Text testID={`${testID}.value`} variant="display" tabular color="onAccentFill" maxFontSizeMultiplier={VALUE_MAX_FONT_SCALE}>
                {String(value)}
              </Text>
              {valueCaption ? (
                <Text variant="caption" color="onAccentFill" align={large ? undefined : 'center'}>
                  {valueCaption}
                </Text>
              ) : null}
            </View>
          ) : valueCaption ? (
            <Text testID={`${testID}.value`} variant="title2" weight={800} color="onAccentFill">
              {valueCaption}
            </Text>
          ) : null}
        </View>
        {action ? (
          <Button variant="inverse" label={action.label} onPress={action.onPress} testID={action.testID ?? `${testID}.action`} />
        ) : null}
      </View>
      {chips && chips.length > 0 ? (
        <View testID={`${testID}.chips`} style={[styles.wrap, { gap: theme.space[2] }]}>
          {chips.map(chip => (
            <StatusBadge key={chip.key} label={chip.label} tone={chip.tone} testID={`${testID}.chip.${chip.key}`} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  stacked: { alignItems: 'flex-start' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  grow: { flex: 1 },
  end: { alignItems: 'center' },
});
