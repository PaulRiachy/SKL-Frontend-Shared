// Blueprint C01 ScreenHeader. Every screen except Home and the material viewer.
// An accent bar (ADR-018, revised by the user 2026-12-08): below the status bar (which sits over the screen
// background), full width, square top corners and rounded bottom corners (20). `accentFill` with white title and white
// translucent buttons in both modes.
// Variants: menu (drawer root) · back (stack screens) · with subtitle · contact (avatar + name + role).
// States: default · scrolled (header shadow) · RTL (the back arrow mirrors through Icon).
// testIDs: `<screen>.header`, `<screen>.menu` | `<screen>.back`, `<screen>.title`, `<screen>.subtitle`. Actions bring their own.
import React, { useContext } from 'react';
import { StatusBar, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DrawerActions, NavigationContext } from '@react-navigation/native';
import { useTheme } from '../../../theme';
import { IconButton, type IconButtonProps } from '../../primitives/IconButton';
import { Text } from '../../primitives/Text';

export type ScreenHeaderLeading = 'menu' | 'back' | 'none';
export type ScreenHeaderAction = Omit<IconButtonProps, 'variant'>;

export interface ScreenHeaderProps {
  /** testID prefix, usually the screen key (`home`, `grades`, …). */
  screen: string;
  title: string;
  subtitle?: string;
  /** Default 'menu'. */
  leading?: ScreenHeaderLeading;
  /** Default: menu opens the drawer, back goes back. */
  onLeading?: () => void;
  actions?: ScreenHeaderAction[];
  /** Contact variant (chat): shown before the title. */
  avatar?: React.ReactNode;
  /** Content scrolled under the header: adds the header shadow. */
  scrolled?: boolean;
}

export function ScreenHeader({
  screen,
  title,
  subtitle,
  leading = 'menu',
  onLeading,
  actions = [],
  avatar,
  scrolled = false,
}: ScreenHeaderProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  // Read the context directly: stories and tests render the header without a navigator.
  const navigation = useContext(NavigationContext);

  const handleLeading = () => {
    if (onLeading) {
      onLeading();
    } else if (leading === 'menu') {
      navigation?.dispatch(DrawerActions.openDrawer());
    } else if (navigation?.canGoBack()) {
      navigation.goBack();
    }
  };

  return (
    <View style={{ paddingTop: insets.top, paddingBottom: theme.space[2] }}>
      {/* The status bar sits over the screen background, above the bar, so its icons follow the mode. */}
      <StatusBar barStyle={theme.isDark ? 'light-content' : 'dark-content'} />
      <View
        testID={`${screen}.header`}
        style={[
          styles.root,
          {
            backgroundColor: theme.colors.accentFill,
            paddingVertical: theme.space[3],
            paddingHorizontal: theme.space.screenPadding,
            gap: theme.space[3],
            // Square top corners (no corner gaps under the status bar), rounded bottom corners.
            borderBottomStartRadius: theme.radius.card,
            borderBottomEndRadius: theme.radius.card,
          },
          // Dark mode's elevation is a full border, which would outline the accent: shadow in light only.
          scrolled && !theme.isDark ? theme.elevation.header : null,
        ]}
      >
      {leading !== 'none' ? (
        <IconButton
          variant="translucent"
          icon={leading === 'menu' ? 'menu' : 'arrow-left'}
          accessibilityLabel={leading === 'menu' ? t('drawer.open') : t('common.back')}
          onPress={handleLeading}
          testID={`${screen}.${leading}`}
        />
      ) : null}
      {avatar ? <View importantForAccessibility="no-hide-descendants">{avatar}</View> : null}
      <View style={styles.titles}>
        <Text testID={`${screen}.title`} variant="title2" weight={800} color="onAccentFill" accessibilityRole="header" numberOfLines={2}>
          {title}
        </Text>
        {subtitle ? (
          <Text testID={`${screen}.subtitle`} variant="bodySmall" color="onAccentFill" numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {actions.length > 0 ? (
        <View style={[styles.actions, { gap: theme.space[2] }]}>
          {actions.map((action, i) => (
            <IconButton key={action.testID ?? `${action.icon}-${i}`} {...action} variant="translucent" />
          ))}
        </View>
      ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flexDirection: 'row', alignItems: 'center' },
  titles: { flex: 1 },
  actions: { flexDirection: 'row', alignItems: 'center' },
});
