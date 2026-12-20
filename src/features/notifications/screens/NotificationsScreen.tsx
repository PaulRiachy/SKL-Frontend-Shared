// #05 Notifications (spec-screens #05, prototype S `notifs` @1969, P `notifs` @2829).
// One feed, newest first, paged (pageSize 20, hasMore). A tap marks the row read (idempotent, the row
// turns read at once) and opens its target through routeForTarget; a target the app can't open yet
// stays here with a toast. The header check marks all as read (prototype `markNotifs`).
// Parents: a row about another child switches to that child first ("Now viewing Maya", C24). A child that is no
// longer linked stays here with the toast: its target would open on the wrong child.
import React, { useCallback, useMemo, useState } from 'react';
import { FlatList, RefreshControl, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useNavigation, type NavigationProp, type ParamListBase } from '@react-navigation/native';
import { errorMessageKey } from '../../../api/errors';
import type { NotificationItem, NotificationType } from '../../../api/types/notifications';
import { NotificationRow } from '../../../components/domain/NotificationRow';
import { EmptyState } from '../../../components/feedback/EmptyState';
import { ErrorState } from '../../../components/feedback/ErrorState';
import { Skeleton } from '../../../components/feedback/Skeleton';
import { Screen } from '../../../components/layout/Screen';
import { FilterChips, type FilterChipOption } from '../../../components/primitives/FilterChips';
import { useToast } from '../../../components/overlays/Toast';
import { useActiveChild } from '../../../hooks/useActiveChild';
import { useNow } from '../../../hooks/useNow';
import { useCopyContext, useRole } from '../../../hooks/useRole';
import { useOpenTarget } from '../../../navigation/useOpenTarget';
import { useTheme } from '../../../theme';
import { feedItems, feedUnread, useMarkAllNotificationsRead, useMarkNotificationRead, useNotifications } from '../api';

export type NotificationFilter = 'all' | 'unread' | 'academic' | 'school' | 'messages' | 'admin';

const GROUPS: Record<Exclude<NotificationFilter, 'all' | 'unread'>, NotificationType[]> = {
  academic: ['grade', 'homework', 'exam', 'material', 'agenda', 'submission'],
  school: ['news', 'announcement', 'school', 'document', 'conduct', 'attendance'],
  messages: ['chat', 'message', 'teacher'],
  admin: ['fee', 'slip', 'meeting', 'invigilation'],
};

/** Client-side filter of the loaded pages (no request). */
export function filterNotifications(items: NotificationItem[], filter: NotificationFilter): NotificationItem[] {
  if (filter === 'all') {
    return items;
  }
  if (filter === 'unread') {
    return items.filter(n => !n.read);
  }
  return items.filter(n => GROUPS[filter].includes(n.type));
}

export function NotificationsScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const role = useRole();
  const copy = useCopyContext();
  const toast = useToast();
  const now = useNow();
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const openTarget = useOpenTarget(navigation);
  const { children } = useActiveChild();
  const feed = useNotifications();
  const markRead = useMarkNotificationRead();
  const markAll = useMarkAllNotificationsRead();
  const unread = feedUnread(feed.data);
  const [filter, setFilter] = useState<NotificationFilter>('all');
  const all = useMemo(() => feedItems(feed.data), [feed.data]);
  // One chip per group that has something in the loaded pages; the active one always stays.
  const options = useMemo<FilterChipOption<NotificationFilter>[]>(() => {
    const keys: NotificationFilter[] = ['all', 'unread', 'academic', 'school', 'messages', 'admin'];
    return keys
      .filter(k => k === 'all' || k === filter || filterNotifications(all, k).length > 0)
      .map(k => ({ key: k, label: t(`notifications.filter.${k}`) }));
  }, [all, filter, t]);

  const onPress = useCallback(
    (n: NotificationItem) => {
      if (!n.read) {
        markRead.mutate(n.id);
      }
      if (!openTarget(n.target, n.studentId)) {
        toast.show({ message: t('notifications.cantOpen') });
      }
    },
    [markRead, openTarget, toast, t],
  );

  // The spinner belongs to the pull: a background refetch doesn't show it.
  const [pulling, setPulling] = useState(false);

  const onMarkAll = () => {
    markAll.mutate(undefined, {
      onSuccess: () => toast.show({ message: t('notifications.markedAll'), tone: 'success' }),
      onError: e => toast.show({ message: t(errorMessageKey(e)), tone: 'error' }),
    });
  };

  return (
    <Screen
      testID="notifications"
      header={{
        title: t('notifications.title'),
        // "2 unread · all your children" (prototype P @2831); hidden until the feed is in.
        subtitle: feed.data
          ? [
              unread > 0 ? t('notifications.unreadCount', { count: unread }) : t('notifications.caughtUp'),
              role === 'parent' && children.length > 1 ? t('notifications.allChildren') : '',
            ]
              .filter(Boolean)
              .join(' · ')
          : undefined,
        actions: [
          {
            icon: 'check',
            onPress: onMarkAll,
            disabled: unread === 0 || markAll.isPending,
            accessibilityLabel: t('notifications.markAll'),
            testID: 'notifications.markAll',
          },
        ],
      }}
      query={{ ...feed, isError: feed.isError && !feed.isFetchNextPageError }}
      isEmpty={d => feedItems(d).length === 0}
      empty={{ icon: 'bell', title: t('notifications.emptyTitle'), message: t('notifications.emptyBody', copy) }}
      skeleton={{ variant: 'list', count: 5 }}
      scroll={false}
    >
      {d => (
        <FlatList
          initialNumToRender={10}
          windowSize={7}
          testID="notifications.list"
          data={filterNotifications(feedItems(d), filter)}
          keyExtractor={n => n.id}
          renderItem={({ item }) => <NotificationRow notification={item} now={now} onPress={onPress} showChild={role === 'parent'} />}
          ItemSeparatorComponent={Separator}
          ListHeaderComponent={
            <View style={{ marginHorizontal: -theme.space.screenPadding, marginBottom: theme.space[3] }}>
              <FilterChips
                options={options}
                value={filter}
                onChange={setFilter}
                accessibilityLabel={t('notifications.filter.label')}
                testID="notifications.filters"
              />
            </View>
          }
          ListEmptyComponent={
            <EmptyState
              icon="bell"
              title={t('notifications.filter.emptyTitle')}
              message={t('notifications.filter.emptyBody')}
              testID="notifications.filterEmpty"
            />
          }
          contentContainerStyle={{ padding: theme.space.screenPadding }}
          onEndReachedThreshold={0.4}
          onEndReached={() => {
            // After a failure only Try again asks: the footer changes the height, which fires this again.
            if (feed.hasNextPage && !feed.isFetchingNextPage && !feed.isFetchNextPageError) {
              feed.fetchNextPage();
            }
          }}
          ListFooterComponent={
            feed.isFetchingNextPage ? (
              <Skeleton variant="list" count={1} testID="notifications.more" />
            ) : feed.isFetchNextPageError ? (
              <ErrorState
                compact
                error={feed.error}
                onRetry={() => {
                  feed.fetchNextPage();
                }}
                testID="notifications.moreError"
              />
            ) : undefined
          }
          refreshControl={
            <RefreshControl
              refreshing={pulling}
              onRefresh={() => {
                setPulling(true);
                feed.refetch().finally(() => setPulling(false));
              }}
              colors={[theme.colors.accent]}
              tintColor={theme.colors.accent}
              progressBackgroundColor={theme.colors.surface}
            />
          }
        />
      )}
    </Screen>
  );
}

function Separator() {
  const theme = useTheme();
  return <View style={{ height: theme.space[3] }} />;
}
