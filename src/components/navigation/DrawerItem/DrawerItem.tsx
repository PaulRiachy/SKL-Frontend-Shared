// Blueprint C10 DrawerItem. One drawer row: icon, label, optional count badge.
// Prototype `.drawer-item`: 21 px icon, 14.5/600 label, radius 12; pressed = surface-2; active = accent-soft
// fill with accent icon and text; `.dbadge` = accent pill with white count. Destructive = Log out (danger).
// The count comes from GET /badges (never computed on the phone).
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { HUGE_TEXT_SCALE, useLargeText } from '../../../hooks/useLargeText';
import { useTheme, type ColorToken } from '../../../theme';
import { formatBadge } from '../../primitives/IconButton';
import { Icon, iconOrFallback } from '../../primitives/Icon';
import { Text } from '../../primitives/Text';

export interface DrawerItemProps {
  /** CMS icon name; unknown names fall back to a dot. */
  icon: string;
  label: string;
  badge?: number;
  active?: boolean;
  destructive?: boolean;
  onPress: () => void;
  testID?: string;
  /** Default `${testID}.badge`. */
  badgeTestID?: string;
}

/** The badge grows with the font, but not past 1.5× (it sits in a 44 pt row). */
const BADGE_MAX_FONT_SCALE = 1.5;

export function DrawerItem({ icon, label, badge, active = false, destructive = false, onPress, testID, badgeTestID }: DrawerItemProps) {
  const theme = useTheme();
  const huge = useLargeText(HUGE_TEXT_SCALE);
  const { t } = useTranslation();
  const hasBadge = typeof badge === 'number' && badge > 0;
  const a11yLabel = hasBadge ? `${label}, ${t('drawer.badge', { count: badge })}` : label;
  const fg: ColorToken = destructive ? 'danger' : active ? 'accent' : 'text';
  const iconColor: ColorToken = destructive ? 'danger' : active ? 'accent' : 'textMuted';

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={a11yLabel}
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        {
          minHeight: theme.layout.minTouch,
          paddingHorizontal: theme.space[3],
          paddingVertical: theme.space[2],
          borderRadius: theme.radius.input,
          gap: theme.space[3],
          backgroundColor: active
            ? theme.colors.accentSoft
            : pressed
              ? destructive
                ? theme.colors.dangerSoft
                : theme.colors.bg
              : 'transparent',
        },
      ]}
    >
      <Icon name={iconOrFallback(icon)} color={iconColor} />
      <View style={[huge ? styles.under : styles.line, { gap: huge ? theme.space[1] : theme.space[3] }]}>
      <Text style={huge ? null : styles.grow} weight={600} color={fg} numberOfLines={2}>
        {label}
      </Text>
      {hasBadge ? (
        <View
          testID={badgeTestID ?? (testID ? `${testID}.badge` : undefined)}
          importantForAccessibility="no-hide-descendants"
          accessibilityElementsHidden
          style={[
            styles.badge,
            {
              backgroundColor: theme.colors.accent,
              borderRadius: theme.radius.pill,
              paddingHorizontal: theme.space[2],
              minWidth: theme.layout.drawerBadge,
              minHeight: theme.layout.drawerBadge,
            },
          ]}
        >
          <Text variant="caption" weight={800} color="onAccent" tabular maxFontSizeMultiplier={BADGE_MAX_FONT_SCALE}>
            {formatBadge(badge)}
          </Text>
        </View>
      ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  grow: { flex: 1 },
  line: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  under: { flex: 1, alignItems: 'flex-start' },
  badge: { alignItems: 'center', justifyContent: 'center' },
});
