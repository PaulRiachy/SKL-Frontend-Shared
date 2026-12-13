// Blueprint C05 QuickAccessGrid. Home (all roles). Order, labels, icons and visibility come from
// GET /cms/config `quickAccess` (build the items with `buildQuickAccessModel`); never hard-code the list.
// Prototype `.qpager`: pages of columns × rows (4 × 2) in a horizontal pager with snap, dots under it
// only when there are 2+ pages. Tile `.qtile`: 66 accent-soft box (radius 19), accent glyph, danger
// count badge at the top-end corner, muted label under it (2 lines).
// Paging is a horizontal FlatList with `pagingEnabled` (no pager library, ADR-017).
import React, { useCallback, useState } from 'react';
import {
  FlatList,
  I18nManager,
  Platform,
  Pressable,
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../../theme';
import { HUGE_TEXT_SCALE, useLargeText } from '../../../hooks/useLargeText';
import { useDelayedFlag } from '../../../hooks/useDelayedFlag';
import { SkeletonBone } from '../../feedback/Skeleton';
import { formatBadge } from '../../primitives/IconButton';
import { Icon, iconOrFallback } from '../../primitives/Icon';
import { Text } from '../../primitives/Text';
import { usePressFeedback } from '../../primitives/usePressFeedback';

export interface QuickAccessItem {
  key: string;
  /** CMS icon name; unknown names fall back to a dot. */
  icon: string;
  label: string;
  badge?: number;
}

export interface QuickAccessGridProps {
  items: QuickAccessItem[];
  onPress: (key: string) => void;
  /** From CMS `quickAccess`. Default 4 × 2. */
  columns?: number;
  rowsPerPage?: number;
  /** Where a short last row sits. Default 'start'. */
  alignment?: 'start' | 'center';
  /** Skeleton tiles (after 300 ms). */
  loading?: boolean;
  testID?: string;
}

/** Badge text stays readable but must not cover the glyph. */
const BADGE_MAX_FONT_SCALE = 1.5;
/** Labels wrap to two lines (French runs ~30 % longer). */
const LABEL_LINES = 2;
/** Larger text: the same tiles in fewer columns, so a label never breaks mid-word (4 × 82 dp on a 360 dp phone). */
const LARGE_COLUMNS = 3;
const HUGE_COLUMNS = 2;

function chunk<T>(items: T[], size: number): T[][] {
  const pages: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    pages.push(items.slice(i, i + size));
  }
  return pages;
}

function Tile({ item, width, onPress, testID }: { item: QuickAccessItem; width: number; onPress: (key: string) => void; testID: string }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const pressFeedback = usePressFeedback();
  const qa = theme.layout.quickAccess;
  const large = useLargeText();
  const hasBadge = typeof item.badge === 'number' && item.badge > 0;
  const label = hasBadge ? t('common.badgeCount', { label: item.label, count: item.badge }) : item.label;
  return (
    <Pressable
      testID={`${testID}.tile.${item.key}`}
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => onPress(item.key)}
      style={[styles.tile, { width, gap: theme.space[2] }]}
    >
      {({ pressed }) => (
        <>
          <View
            style={[
              styles.center,
              { width: qa.box, height: qa.box, borderRadius: qa.radius, backgroundColor: theme.colors.accentSoft },
              pressFeedback(pressed),
            ]}
          >
            <Icon name={iconOrFallback(item.icon)} size={qa.glyph} color="accent" />
            {hasBadge ? (
              <View
                testID={`${testID}.badge.${item.key}`}
                importantForAccessibility="no-hide-descendants"
                accessibilityElementsHidden
                style={[
                  styles.badge,
                  styles.center,
                  {
                    top: -theme.space[1],
                    end: -theme.space[1],
                    minWidth: qa.badge,
                    minHeight: qa.badge,
                    paddingHorizontal: theme.space[1],
                    borderRadius: theme.radius.pill,
                    backgroundColor: theme.colors.danger,
                  },
                ]}
              >
                <Text variant="caption" weight={800} tabular color="onAccent" maxFontSizeMultiplier={BADGE_MAX_FONT_SCALE}>
                  {formatBadge(item.badge ?? 0)}
                </Text>
              </View>
            ) : null}
          </View>
          <Text
            variant="caption"
            weight={600}
            color="textMuted"
            align="center"
            numberOfLines={LABEL_LINES}
            style={{ maxWidth: large ? width : qa.labelWidth }}
          >
            {item.label}
          </Text>
        </>
      )}
    </Pressable>
  );
}

/** True when the pager offset runs against the reading direction (Android in RTL). */
export function pagerIsMirrored(): boolean {
  return I18nManager.isRTL && Platform.OS === 'android';
}

export function QuickAccessGrid({
  items,
  onPress,
  columns: cmsColumns = 4,
  rowsPerPage: cmsRows = 2,
  alignment = 'start',
  loading = false,
  testID = 'home.quickAccess',
}: QuickAccessGridProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const showBones = useDelayedFlag(loading);
  const huge = useLargeText(HUGE_TEXT_SCALE);
  const large = useLargeText();
  const columns = Math.min(cmsColumns, huge ? HUGE_COLUMNS : large ? LARGE_COLUMNS : cmsColumns);
  const rowsPerPage = columns < cmsColumns ? Math.ceil((cmsColumns * cmsRows) / Math.max(1, columns)) : cmsRows;
  const [width, setWidth] = useState(0);
  const [page, setPage] = useState(0);
  const perPage = Math.max(1, columns * rowsPerPage);
  const pages = chunk(items, perPage);
  const tileWidth = width / Math.max(1, columns);
  const qa = theme.layout.quickAccess;

  const onLayout = useCallback((e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width), []);
  const onScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (width <= 0) {
        return;
      }
      const raw = Math.min(pages.length - 1, Math.max(0, Math.round(e.nativeEvent.contentOffset.x / width)));
      // Android measures a horizontal pager's offset from the left edge even in RTL, where page 1 sits on
      // the right: mirror it so the active dot (dots are laid out RTL too) matches the page shown.
      const next = pagerIsMirrored() ? pages.length - 1 - raw : raw;
      setPage(prev => (prev === next ? prev : next));
    },
    [width, pages.length],
  );

  if (loading) {
    return (
      <View
        testID={`${testID}.loading`}
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel={t('common.loading')}
        accessibilityState={{ busy: true }}
        // Reserve the grid's height during the 300 ms wait, so content doesn't jump when the bones appear.
        style={[
          styles.wrapRow,
          { rowGap: theme.space[4], minHeight: rowsPerPage * (qa.box + theme.space[2] + theme.layout.skeleton.line) + (rowsPerPage - 1) * theme.space[4] },
        ]}
      >
        {showBones
          ? Array.from({ length: perPage }, (_, i) => (
              <View
                key={i}
                importantForAccessibility="no-hide-descendants"
                accessibilityElementsHidden
                style={[styles.center, { width: `${100 / Math.max(1, columns)}%`, gap: theme.space[2] }]}
              >
                <SkeletonBone width={qa.box} height={qa.box} />
                <SkeletonBone width={qa.box} height={theme.layout.skeleton.line} />
              </View>
            ))
          : null}
      </View>
    );
  }

  const renderPage = ({ item: pageItems, index }: { item: QuickAccessItem[]; index: number }) => (
    // paddingTop: the tile badge sits `space[1]` above the tile; the horizontal pager clips overflow.
    <View testID={`${testID}.page.${index}`} style={{ width, gap: theme.space[4], paddingTop: theme.space[1] }}>
      {chunk(pageItems, columns).map((row, r) => (
        <View
          key={r}
          style={[styles.row, alignment === 'center' && row.length < columns ? styles.justifyCenter : null]}
        >
          {row.map(item => (
            <Tile key={item.key} item={item} width={tileWidth} onPress={onPress} testID={testID} />
          ))}
        </View>
      ))}
    </View>
  );

  return (
    <View testID={testID} onLayout={onLayout} style={{ gap: theme.space[3] }}>
      {width > 0 ? (
        <FlatList
          horizontal
          pagingEnabled
          data={pages}
          keyExtractor={(_, i) => String(i)}
          renderItem={renderPage}
          showsHorizontalScrollIndicator={false}
          onScroll={onScroll}
          scrollEventThrottle={16}
          getItemLayout={(_, index) => ({ length: width, offset: width * index, index })}
          testID={`${testID}.pager`}
        />
      ) : null}
      {pages.length > 1 ? (
        <View
          testID={`${testID}.dots`}
          accessible
          accessibilityLabel={t('home.quickAccess.page', { page: page + 1, total: pages.length })}
          style={[styles.row, styles.justifyCenter, { gap: theme.space[2] }]}
        >
          {pages.map((_, i) => (
            <View
              key={i}
              testID={`${testID}.dot.${i}`}
              style={{
                width: i === page ? theme.layout.pageDot.activeWidth : theme.layout.pageDot.size,
                height: theme.layout.pageDot.size,
                borderRadius: theme.radius.pill,
                backgroundColor: i === page ? theme.colors.accent : theme.colors.border,
              }}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap' },
  justifyCenter: { justifyContent: 'center' },
  center: { alignItems: 'center', justifyContent: 'center' },
  tile: { alignItems: 'center' },
  badge: { position: 'absolute' },
});
