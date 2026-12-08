// Decorative cedar watermark for accent surfaces (Blueprint C02 HomeHero, C09 DrawerHeader).
// Prototype: a white cedar (`onAccentFill`) `::after` bleeding off the bottom-end corner (inset-inline-end, so it flips in RTL).
// Opacity is capped at 10 % (blueprint C02) so text over it keeps 4.5:1. Hidden from screen readers.
import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '../../../theme';

/** Prototype `CEDAR_SVG` (24 × 24 grid, filled). */
export const CEDAR_PATH = 'M12 2.5 7.5 8h2.2L6 12.5h2.8L4.5 17.5H11v4h2v-4h6.5l-4.3-5h2.8L14.3 8h2.2z';
const VIEWBOX = '0 0 24 24';

export interface CedarMarkProps {
  /** Default: the hero size (170). The drawer header uses `layout.watermark.drawerSize`. */
  size?: number;
  /** Logo mode (sign-in brand tile, prototype `.logo-tile`): inline and fully opaque, not a watermark. */
  logo?: boolean;
  testID?: string;
}

export function CedarMark({ size, logo = false, testID = 'cedarMark' }: CedarMarkProps) {
  const theme = useTheme();
  const w = theme.layout.watermark;
  const s = size ?? w.size;
  const scale = s / w.size;
  return (
    <View
      testID={testID}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={
        logo
          ? { width: s, height: s }
          : [styles.root, { width: s, height: s, end: w.offsetEnd * scale, bottom: w.offsetBottom * scale, opacity: w.opacity }]
      }
    >
      <Svg width={s} height={s} viewBox={VIEWBOX}>
        <Path d={CEDAR_PATH} fill={theme.colors.onAccentFill} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { position: 'absolute' },
});
