// Screen wrapper (C11): one place for the CONVENTIONS "four states, always".
// ScreenHeader on top, OfflineBanner under it, then by query state:
//   data                 → content (pull-to-refresh keeps it on screen)
//   data + error         → content with a compact ErrorState on top (cached data stays visible)
//   data, isEmpty(data)  → EmptyState
//   no data, loading     → nothing for 300 ms, then a Skeleton (never a full-screen spinner)
//   no data, error       → full ErrorState, Try again = refetch
// Without `query` it is just the shell (header, banner, safe area, scroll).
//
//   const q = useHomework();
//   <Screen testID="homework" header={{ title: t('homework.title') }} query={q}
//           isEmpty={d => d.items.length === 0} empty={{ title: …, message: … }} skeleton={{ variant: 'list' }}>
//     {data => <HomeworkList items={data.items} />}
//   </Screen>
import React, { useCallback, useContext, useRef, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { NavigationContext } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { errorStateCopy } from '../../../api/errors';
import { useDelayedFlag } from '../../../hooks/useDelayedFlag';
import { useDrawerKeys } from '../../../navigation/drawerKeys';
import { useTheme } from '../../../theme';
import { EmptyState, type EmptyStateProps } from '../../feedback/EmptyState';
import { ErrorState } from '../../feedback/ErrorState';
import { OfflineBanner } from '../../feedback/OfflineBanner';
import { Skeleton, type SkeletonProps } from '../../feedback/Skeleton';
import { useToastInset } from '../../overlays/Toast';
import { ScreenHeader, type ScreenHeaderProps } from '../../navigation/ScreenHeader';

/** The parts of a TanStack `UseQueryResult` the Screen reads. */
export interface ScreenQuery<T> {
  data: T | undefined;
  error: unknown;
  isError: boolean;
  isFetching: boolean;
  dataUpdatedAt: number;
  refetch: () => Promise<unknown>;
}

export type ScreenState = 'content' | 'staleError' | 'empty' | 'loading' | 'error';

export function screenState<T>(query: ScreenQuery<T> | undefined, isEmpty?: (data: T) => boolean): ScreenState {
  if (!query) {
    return 'content';
  }
  if (query.data === undefined) {
    return query.isError ? 'error' : 'loading';
  }
  if (isEmpty?.(query.data)) {
    return 'empty';
  }
  return query.isError ? 'staleError' : 'content';
}

/** What a ScrollView ref points at (RN 0.88's ScrollView is a function component). */
export type ScrollViewHandle = React.ComponentRef<typeof ScrollView>;

export interface ScreenProps<T> {
  /** Screen key: testID prefix (`<id>.header`, `<id>.skeleton`, `<id>.error`, `<id>.empty`, `<id>.content`). */
  testID: string;
  /** Header props, or false for screens with their own top (Home hero). */
  header: Omit<ScreenHeaderProps, 'screen' | 'scrolled'> | false;
  query?: ScreenQuery<T>;
  isEmpty?: (data: T) => boolean;
  /** Required with `isEmpty`: each list has its own wording (C49). */
  empty?: EmptyStateProps;
  skeleton?: SkeletonProps;
  /** Pull-to-refresh. Default: `query.refetch` when a query is given. Pass null to turn it off. */
  onRefresh?: (() => Promise<unknown>) | null;
  /** Default true. False for screens that bring their own FlatList (they own refresh too). */
  scroll?: boolean;
  /** Controls that stay put in every state (tabs, a class filter): under the header, above loading / error / empty / content. */
  top?: React.ReactNode;
  /** Sticky bottom area (buttons), above the bottom inset. */
  footer?: React.ReactNode;
  /** Full ErrorState: Help & support. Default: opens the app's `help` drawer screen (#37), when it has one. */
  onHelp?: () => void;
  /**
   * Full-bleed top that scrolls with the content (Home hero, C02). Use with `header={false}`: the hero
   * owns the top safe-area inset, and the OfflineBanner sits under it. Needs `scroll` (the default).
   */
  hero?: React.ReactNode;
  /**
   * With `hero`: a compact ScreenHeader pinned at the top once the hero is half scrolled away (prototype
   * home `minihead`). testIDs use `<testID>.mini` as the screen prefix (`home.mini.header`, `home.mini.menu`).
   */
  collapsedHeader?: Omit<ScreenHeaderProps, 'screen' | 'scrolled'>;
  /** With `scroll`: called once each time the user scrolls near the end (C18: older pages of a cursor feed). */
  onEndReached?: () => void;
  /** With `scroll`: the ScrollView, for `scrollTo` (C18: jump to a lesson). */
  scrollRef?: React.Ref<ScrollViewHandle>;
  children: React.ReactNode | ((data: T) => React.ReactNode);
}

export function Screen<T>({
  testID,
  header,
  query,
  isEmpty,
  empty,
  skeleton,
  onRefresh,
  scroll = true,
  top,
  footer,
  onHelp,
  hero,
  collapsedHeader,
  onEndReached,
  scrollRef,
  children,
}: ScreenProps<T>) {
  const theme = useTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  // A toast floats over the bottom for a few seconds: everything under it moves clear (C22).
  const toastInset = useToastInset();
  const [scrolled, setScrolled] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const state = screenState(query, isEmpty);
  const showSkeleton = useDelayedFlag(state === 'loading');

  const refresh = onRefresh === null ? undefined : onRefresh ?? query?.refetch;
  const handleRefresh = useCallback(async () => {
    if (!refresh) {
      return;
    }
    setRefreshing(true);
    try {
      await refresh();
    } finally {
      setRefreshing(false);
    }
  }, [refresh]);

  const [heroHeight, setHeroHeight] = useState(0);
  const [collapsed, setCollapsed] = useState(false);
  const endFired = useRef(false);
  const onScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const y = e.nativeEvent.contentOffset.y;
      const next = y > 0;
      setScrolled(prev => (prev === next ? prev : next));
      const nextCollapsed = heroHeight > 0 && y > heroHeight / 2;
      setCollapsed(prev => (prev === nextCollapsed ? prev : nextCollapsed));
      if (onEndReached) {
        const { layoutMeasurement, contentSize } = e.nativeEvent;
        const near = y + layoutMeasurement.height >= contentSize.height - layoutMeasurement.height / 2;
        if (near && !endFired.current) {
          endFired.current = true;
          onEndReached();
        } else if (!near) {
          endFired.current = false;
        }
      }
    },
    [heroHeight, onEndReached],
  );

  // Read the context directly: stories and tests render a Screen without a navigator.
  const navigation = useContext(NavigationContext);
  const hasHelp = useDrawerKeys().has('help') && testID !== 'help';
  const openHelp = onHelp ?? (navigation && hasHelp ? () => navigation.navigate('help' as never) : undefined);

  const id = (part: string) => `${testID}.${part}`;
  const retry = query ? () => query.refetch() : undefined;

  let body: React.ReactNode;
  switch (state) {
    case 'loading':
      body = showSkeleton ? (
        // `scroll={false}`: the list pads its own content, so the states pad themselves.
        <View style={scroll ? null : { padding: theme.space.screenPadding }}>
          <Skeleton testID={id('skeleton')} {...skeleton} />
        </View>
      ) : null;
      break;
    case 'error':
      body = <ErrorState testID={id('error')} error={query?.error} onRetry={retry} retrying={query?.isFetching} onHelp={openHelp} />;
      break;
    case 'empty':
      body = <EmptyState testID={id('empty')} title={t('common.emptyTitle')} message={t('common.emptyBody')} {...empty} />;
      break;
    default: {
      const content = typeof children === 'function' ? (query?.data !== undefined ? children(query.data) : null) : children;
      body = (
        <View testID={id('content')} style={[{ gap: theme.space[4] }, scroll ? null : styles.flex]}>
          {/* Offline with cached data: the OfflineBanner already says so. */}
          {state === 'staleError' && errorStateCopy(query?.error).kind !== 'offline' ? (
            <View style={scroll ? null : { paddingHorizontal: theme.space.screenPadding, paddingTop: theme.space[4] }}>
              <ErrorState compact testID={id('staleError')} error={query?.error} onRetry={retry} retrying={query?.isFetching} />
            </View>
          ) : null}
          {content}
        </View>
      );
    }
  }

  // Full-screen states centre in the remaining space; content scrolls.
  const fills = state === 'error' || state === 'empty';
  const bottomPad = footer ? theme.space[4] : insets.bottom + theme.space[4] + toastInset;
  const banner = <OfflineBanner lastSyncedAt={query?.dataUpdatedAt} testID={id('offline')} />;

  return (
    <View testID={testID} style={[styles.root, { backgroundColor: theme.colors.bg }]}>
      {header ? (
        <ScreenHeader screen={testID} scrolled={scrolled} {...header} />
      ) : (
        // With a hero too: the status bar keeps an opaque strip, so content never scrolls under it.
        <View style={{ height: insets.top, backgroundColor: theme.colors.bg }} />
      )}
      {hero && scroll ? null : banner}
      {top ? (
        <View testID={id('top')} style={{ paddingHorizontal: theme.space.screenPadding, paddingTop: theme.space[3] }}>
          {top}
        </View>
      ) : null}
      {scroll ? (
        <ScrollView
          ref={scrollRef}
          testID={id('scroll')}
          onContentSizeChange={() => {
            endFired.current = false;
          }}
          style={styles.flex}
          contentContainerStyle={[
            fills ? styles.grow : null,
            hero ? null : { padding: theme.space.screenPadding, paddingBottom: bottomPad },
          ]}
          onScroll={onScroll}
          scrollEventThrottle={16}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            refresh ? (
              <RefreshControl
                refreshing={refreshing}
                onRefresh={handleRefresh}
                colors={[theme.colors.accent]}
                tintColor={theme.colors.accent}
                progressBackgroundColor={theme.colors.surface}
              />
            ) : undefined
          }
        >
          {hero ? (
            <>
              <View testID={id('hero.box')} onLayout={e => setHeroHeight(e.nativeEvent.layout.height)}>
                {hero}
              </View>
              {banner}
              <View style={[fills ? styles.grow : null, { padding: theme.space.screenPadding, paddingBottom: bottomPad }]}>
                {body}
              </View>
            </>
          ) : (
            body
          )}
        </ScrollView>
      ) : (
        <View style={[styles.flex, { paddingBottom: footer ? theme.space[0] : insets.bottom + toastInset }]}>{body}</View>
      )}
      {hero && scroll && collapsedHeader && collapsed ? (
        <View style={[styles.pinned, { top: theme.space[0] }]}>
          <ScreenHeader screen={id('mini')} scrolled {...collapsedHeader} />
        </View>
      ) : null}
      {footer ? (
        <View
          testID={id('footer')}
          style={{
            gap: theme.space[2],
            paddingHorizontal: theme.space.screenPadding,
            paddingTop: theme.space[3],
            paddingBottom: insets.bottom + theme.space[3] + toastInset,
            backgroundColor: theme.colors.surface,
            borderTopWidth: theme.layout.hairline,
            borderTopColor: theme.colors.border,
          }}
        >
          {footer}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  pinned: { position: 'absolute', start: 0, end: 0 },
  root: { flex: 1 },
  flex: { flex: 1 },
  grow: { flexGrow: 1 },
});
