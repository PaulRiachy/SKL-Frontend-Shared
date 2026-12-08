// Blueprint C08 DrawerMenu. The drawer of every role, opened from the header menu button (Android back
// closes it). Groups, order, labels and icons come from GET /cms/config `sidebar` (build them with
// `buildDrawerModel`); counts from GET /badges. Group labels for every role (CMS-driven); a later group
// without a label gets a divider instead (prototype `.drawer-sep`). The header stays fixed and the list
// scrolls. States: list · loading (skeleton rows after 300 ms) · error (message + retry).
// No "Switch workspace" row: one role per app (ADR-001 wins over the blueprint note).
import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../../theme';
import { useDelayedFlag } from '../../../hooks/useDelayedFlag';
import { SkeletonBone } from '../../feedback/Skeleton';
import { Button } from '../../primitives/Button';
import { Text } from '../../primitives/Text';
import { DrawerItem } from '../DrawerItem';
import { DrawerSection } from '../DrawerSection';

export interface DrawerMenuItem {
  key: string;
  icon: string;
  label: string;
  badge?: number;
}

export interface DrawerMenuGroup {
  key: string;
  label?: string;
  items: DrawerMenuItem[];
}

export interface DrawerMenuProps {
  /** Usually a DrawerHeader. */
  header?: React.ReactNode;
  groups: DrawerMenuGroup[];
  activeKey?: string;
  onSelect: (key: string) => void;
  /** Usually a DrawerFooter. */
  footer?: React.ReactNode;
  /** The CMS config is loading (no groups yet). */
  loading?: boolean;
  /** The CMS config failed (no groups to show). */
  error?: boolean;
  onRetry?: () => void;
  testID?: string;
}

const SKELETON_ROWS = 6;

export function DrawerMenu({
  header,
  groups,
  activeKey,
  onSelect,
  footer,
  loading = false,
  error = false,
  onRetry,
  testID = 'drawer',
}: DrawerMenuProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const showSkeleton = useDelayedFlag(loading && groups.length === 0);

  let body: React.ReactNode;
  if (groups.length > 0) {
    body = groups.map((group, index) => (
      <DrawerSection
        key={group.key}
        testID={`${testID}.group.${group.key}`}
        label={group.label}
        divider={index > 0 && !group.label}
      >
        {group.items.map(item => (
          <DrawerItem
            key={item.key}
            icon={item.icon}
            label={item.label}
            badge={item.badge}
            active={item.key === activeKey}
            onPress={() => onSelect(item.key)}
            testID={`${testID}.item.${item.key}`}
            badgeTestID={`${testID}.badge.${item.key}`}
          />
        ))}
      </DrawerSection>
    ));
  } else if (loading) {
    body = showSkeleton ? (
      <View
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel={t('common.loading')}
        accessibilityState={{ busy: true }}
        style={{ gap: theme.space[2], paddingTop: theme.space[2] }}
      >
        {Array.from({ length: SKELETON_ROWS }, (_, i) => (
          <View key={i} testID={`${testID}.skeleton`}>
            <SkeletonBone height={theme.layout.minTouch} />
          </View>
        ))}
      </View>
    ) : null;
  } else if (error || !loading) {
    body = (
      <View style={{ gap: theme.space[3], padding: theme.space[3] }}>
        <Text variant="bodySmall" color="textMuted" accessibilityRole="alert" accessibilityLiveRegion="polite">
          {t('drawer.menuError')}
        </Text>
        {error && onRetry ? (
          <Button variant="secondary" fullWidth={false} label={t('common.retry')} onPress={onRetry} testID={`${testID}.retry`} />
        ) : null}
      </View>
    );
  }

  return (
    <View testID={testID} style={[styles.grow, { backgroundColor: theme.colors.surface }]}>
      {header}
      <ScrollView
        style={styles.grow}
        contentContainerStyle={{ paddingHorizontal: theme.space[3], paddingVertical: theme.space[3] }}
        testID={`${testID}.list`}
      >
        {body}
      </ScrollView>
      {footer}
    </View>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1 },
});
