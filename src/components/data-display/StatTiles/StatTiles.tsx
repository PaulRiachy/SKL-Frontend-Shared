// Blueprint C28 StatTiles. Homework counters (To do · Missing · Submitted · Marked), conduct summary,
// attendance counts. Prototype `.stat`: up to 4 white tiles in a row (radius 14, padding 14), value 22/800,
// label 11 muted. A tile with a tone colours its value (Missing in red when above 0: the caller decides,
// from what the API returns). Values are displayed, never computed. Loading: bones after 300 ms.
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme, type ColorToken } from '../../../theme';
import { useLargeText } from '../../../hooks/useLargeText';
import { useDelayedFlag } from '../../../hooks/useDelayedFlag';
import { SkeletonBone } from '../../feedback/Skeleton';
import { toneColors, type StatusTone } from '../../primitives/StatusBadge';
import { Text } from '../../primitives/Text';

export interface StatTileItem {
  key: string;
  value: string | number;
  label: string;
  /** Highlight the value (e.g. Missing = 'danger'). Default: plain text colour. */
  tone?: StatusTone;
}

export interface StatTilesProps {
  items: StatTileItem[];
  loading?: boolean;
  /** Tiles shown while loading. Default 4. */
  loadingCount?: number;
  /** Smaller tiles, number centred over the label, soft card shadow instead of a border (homework #12, C16). */
  compact?: boolean;
  /** Full-size tiles with the number and label centred (class detail #49, C29). Compact tiles are always centred. */
  centered?: boolean;
  testID?: string;
}

export function StatTiles({ items, loading = false, loadingCount = 4, compact = false, centered = false, testID = 'statTiles' }: StatTilesProps) {
  const middle = compact || centered;
  const theme = useTheme();
  const { t } = useTranslation();
  const showBones = useDelayedFlag(loading);
  // Four tiles no longer fit one row: wrap to 2 × 2.
  const wrap = useLargeText();
  const tile = compact
    ? {
        ...(wrap ? styles.half : styles.quarter),
        ...styles.center,
        paddingVertical: theme.space[2],
        paddingHorizontal: theme.space[1],
        borderRadius: theme.radius.input,
        backgroundColor: theme.colors.surface,
        ...theme.elevation.card,
      }
    : {
        ...(wrap ? styles.half : styles.quarter),
        padding: theme.space[3],
        gap: theme.space[1],
        borderRadius: theme.radius.input,
        borderWidth: theme.layout.hairline,
        borderColor: theme.colors.border,
        backgroundColor: theme.colors.surface,
      };

  if (loading) {
    return (
      <View
        testID={`${testID}.loading`}
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel={t('common.loading')}
        accessibilityState={{ busy: true }}
        style={[styles.row, { gap: theme.space[2] }]}
      >
        {showBones
          ? Array.from({ length: loadingCount }, (_, i) => (
              <View key={i} style={tile} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
                <SkeletonBone height={theme.space[5]} width={theme.layout.skeleton.shortLine} />
                <SkeletonBone height={theme.layout.skeleton.line} />
              </View>
            ))
          : null}
      </View>
    );
  }

  return (
    <View testID={testID} style={[styles.row, { gap: theme.space[2] }]}>
      {items.map(item => {
        const color: ColorToken = item.tone ? toneColors[item.tone].fg : 'text';
        return (
          <View
            key={item.key}
            testID={`${testID}.${item.key}`}
            accessible
            accessibilityLabel={`${item.label}: ${item.value}`}
            style={tile}
          >
            <Text variant={compact ? 'title2' : 'title1'} weight={800} tabular color={color} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} align={middle ? 'center' : undefined}>
              {String(item.value)}
            </Text>
            <Text variant="caption" color="textMuted" numberOfLines={2} align={middle ? 'center' : undefined}>
              {item.label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap' },
  quarter: { flex: 1 },
  half: { flexGrow: 1, flexBasis: '45%' },
  center: { alignItems: 'center', justifyContent: 'center' },
});
