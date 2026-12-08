// Blueprint C27 KpiTile. Home heroes: student 2, parent 2 (on white, under the hero), teacher 4.
// Prototype `.tile`: translucent white on the accent, radius 14, value 22/800 tabular, label 11/600.
// The value is shown as the API sends it (never computed here). Loading: bones after 300 ms.
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme, type ColorToken } from '../../../theme';
import { useDelayedFlag } from '../../../hooks/useDelayedFlag';
import { SkeletonBone } from '../../feedback/Skeleton';
import { Text } from '../../primitives/Text';
import { usePressFeedback } from '../../primitives/usePressFeedback';

/** onAccent: translucent, inside an accent hero · surface: a white card (parent home). */
export type KpiTileTone = 'onAccent' | 'surface';

export interface KpiTileProps {
  value?: string | number;
  /** Small suffix after the value ("/20", "%"). */
  unit?: string;
  label: string;
  onPress?: () => void;
  tone?: KpiTileTone;
  loading?: boolean;
  testID?: string;
  /** Default: "label: value unit". */
  accessibilityLabel?: string;
}

export function KpiTile({ value, unit, label, onPress, tone = 'onAccent', loading = false, testID, accessibilityLabel }: KpiTileProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const pressFeedback = usePressFeedback();
  const showBones = useDelayedFlag(loading);
  const onAccent = tone === 'onAccent';
  const valueColor: ColorToken = onAccent ? 'onAccentFill' : 'accent';
  const labelColor: ColorToken = onAccent ? 'onAccentFill' : 'textMuted';
  const frame = [
    styles.root,
    {
      borderRadius: theme.radius.input,
      paddingVertical: theme.space[3],
      paddingHorizontal: theme.space[3],
      gap: theme.space[1],
      backgroundColor: onAccent ? theme.colors.translucentOnAccent : theme.colors.surface,
    },
    onAccent ? null : { borderWidth: theme.layout.hairline, borderColor: theme.colors.border },
  ];

  if (loading) {
    return (
      <View
        testID={testID}
        style={frame}
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel={t('common.loading')}
        accessibilityState={{ busy: true }}
      >
        {showBones ? (
          <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={{ gap: theme.space[2] }}>
            <SkeletonBone height={theme.space[5]} width={theme.layout.skeleton.shortLine} onAccent={onAccent} />
            <SkeletonBone height={theme.layout.skeleton.line} onAccent={onAccent} />
          </View>
        ) : null}
      </View>
    );
  }

  const shown = value === undefined || value === null ? '—' : String(value);
  const a11y = accessibilityLabel ?? `${label}: ${shown}${unit ?? ''}`;
  const body = (
    <>
      <Text variant="title1" weight={800} tabular color={valueColor}>
        {shown}
        {unit ? (
          <Text variant="bodySmall" weight={700} tabular color={valueColor}>
            {unit}
          </Text>
        ) : null}
      </Text>
      <Text variant="caption" weight={600} color={labelColor} numberOfLines={2}>
        {label}
      </Text>
    </>
  );

  if (onPress) {
    return (
      <Pressable
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={a11y}
        onPress={onPress}
        style={({ pressed }) => [frame, pressFeedback(pressed)]}
      >
        {body}
      </Pressable>
    );
  }
  return (
    <View testID={testID} accessible accessibilityLabel={a11y} style={frame}>
      {body}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
