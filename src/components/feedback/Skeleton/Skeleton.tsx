// Blueprint C47 Skeleton. First load of every list and card screen. Never a full-screen spinner.
// Shapes follow the real rows (list rows, cards, tiles, text lines). Soft pulse (1.2 s), static with
// "reduce motion" (§2.5). Show it only after 300 ms: pair with `useDelayedFlag` (Screen does this).
// Read as one "Loading…" element; the bones are hidden from screen readers.
import React, { useEffect } from 'react';
import { StyleSheet, View, type DimensionValue } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../../theme';

export type SkeletonVariant = 'list' | 'card' | 'tiles' | 'text';

export interface SkeletonProps {
  variant?: SkeletonVariant;
  /** Number of rows / cards / tiles / lines. Default 3 (tiles: 4). */
  count?: number;
  testID?: string;
}

/** Lowest opacity of the pulse. */
const PULSE_LOW = 0.5;

export interface SkeletonBoneProps {
  width?: DimensionValue;
  height: number;
  round?: boolean;
  /** On an accent surface (hero KPIs, drawer header): a translucent bone instead of the neutral one. */
  onAccent?: boolean;
}

/** One static bone, for components that draw their own loading shape (KpiTile, QuickAccessGrid…). */
export function SkeletonBone({ width = '100%', height, round = false, onAccent = false }: SkeletonBoneProps) {
  const theme = useTheme();
  return (
    <View
      style={{
        width,
        height,
        borderRadius: round ? theme.radius.pill : theme.radius.badge,
        backgroundColor: onAccent ? theme.colors.translucentOnAccent : theme.colors.neutralSoft,
      }}
    />
  );
}

const Bone = SkeletonBone;

export function Skeleton({ variant = 'list', count, testID }: SkeletonProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const reduced = useReducedMotion();
  const opacity = useSharedValue(1);
  const n = count ?? (variant === 'tiles' ? 4 : 3);
  const sk = theme.layout.skeleton;

  useEffect(() => {
    if (reduced) {
      opacity.value = 1;
      return;
    }
    opacity.value = withRepeat(withTiming(PULSE_LOW, { duration: theme.motion.skeletonPulse / 2 }), -1, true);
    return () => cancelAnimation(opacity);
  }, [reduced, opacity, theme.motion.skeletonPulse]);

  const pulse = useAnimatedStyle(() => ({ opacity: opacity.value }));
  const items = Array.from({ length: n }, (_, i) => i);
  const cardFrame = {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.card,
    padding: theme.space.cardPadding,
    gap: theme.space[2],
  };

  let bones: React.ReactNode;
  switch (variant) {
    case 'text':
      bones = items.map(i => <Bone key={i} height={sk.line} width={i === n - 1 ? sk.shortLine : '100%'} />);
      break;
    case 'tiles':
      bones = (
        <View style={[styles.wrap, { gap: theme.space[3] }]}>
          {items.map(i => (
            <View key={i} style={[styles.tile, cardFrame, { height: sk.tile }]}>
              <Bone height={sk.line} width={sk.shortLine} />
              <Bone height={theme.space[5]} width={sk.shortLine} />
            </View>
          ))}
        </View>
      );
      break;
    case 'card':
      bones = items.map(i => (
        <View key={i} style={[cardFrame, { height: sk.card }]}>
          <Bone height={sk.line} width={sk.shortLine} />
          <Bone height={sk.line} />
          <Bone height={sk.line} />
        </View>
      ));
      break;
    case 'list':
    default:
      bones = items.map(i => (
        <View key={i} style={[styles.listRow, cardFrame, { gap: theme.space[3], minHeight: theme.layout.listRowMinHeight }]}>
          <Bone height={theme.layout.avatar[40]} width={theme.layout.avatar[40]} round />
          <View style={[styles.flex, { gap: theme.space[2] }]}>
            <Bone height={sk.line} width={sk.shortLine} />
            <Bone height={sk.line} />
          </View>
        </View>
      ));
  }

  return (
    <Animated.View
      testID={testID}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={t('common.loading')}
      accessibilityState={{ busy: true }}
      style={[{ gap: theme.space[3] }, pulse]}
    >
      <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={{ gap: theme.space[3] }}>
        {bones}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  tile: { flexGrow: 1, flexBasis: '40%' },
  listRow: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
});
