// #10 School news (spec-screens #10, prototype S `news` @1809, P `news` @2873).
// School and class announcements, newest first, paged (pageSize 20, `total`). Cards show the server text
// as-is. An attachment opens in the Material viewer (`news.viewer`, all the post's files, "Next attachment"
// moves through them); the kind comes from the content type or the file name (ADR-025). A CTA opens its
// drawer key when the app has it, otherwise nothing happens. Parents (C24) pass the active child; teachers
// (C36) get the "Sent by me" tab and the New announcement button.
import React, { useCallback } from 'react';
import { FlatList, RefreshControl, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useNavigation, type NavigationProp, type ParamListBase } from '@react-navigation/native';
import type { Announcement } from '../../../api/types/announcements';
import { AnnouncementCard } from '../../../components/domain/AnnouncementCard';
import { ErrorState } from '../../../components/feedback/ErrorState';
import { Skeleton } from '../../../components/feedback/Skeleton';
import { Screen } from '../../../components/layout/Screen';
import { useNow } from '../../../hooks/useNow';
import { useCopyContext, useRole } from '../../../hooks/useRole';
import { useStudentScope, withChildName } from '../../../hooks/useStudentScope';
import { useDrawerKeys } from '../../../navigation/drawerKeys';
import { useTheme } from '../../../theme';
import { kindForAttachment, openViewer, type ViewerItem } from '../../materials/viewerRoute';
import { announcementItems, useAnnouncements } from '../api';

/** The drawer key whose stack holds this screen's viewer route. */
const DRAWER_KEY = 'news';

export function toViewerItems(a: Announcement): ViewerItem[] {
  return a.attachments.map(f => ({ fileId: f.fileId, title: f.name, kind: kindForAttachment(f), caption: `${a.by.name} · ${a.title}` }));
}

export function SchoolNewsScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const now = useNow();
  const role = useRole();
  const knownKeys = useDrawerKeys();
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const scope = useStudentScope();
  const copy = useCopyContext();
  // Students and teachers: the server knows their classes. Parents: the active child's.
  const feed = useAnnouncements(role === 'parent' ? { studentId: scope.studentId } : {});

  const onOpenAttachment = useCallback(
    (a: Announcement, index: number) => openViewer(navigation, DRAWER_KEY, toViewerItems(a), index),
    [navigation],
  );
  const onCta = useCallback(
    (a: Announcement) => {
      if (a.cta && knownKeys.has(a.cta.targetScreen)) {
        navigation.navigate(a.cta.targetScreen);
      }
    },
    [knownKeys, navigation],
  );

  return (
    <Screen
      testID="news"
      header={{ title: t('news.title'), subtitle: withChildName(scope, t('news.subtitle')) }}
      // A failed next page shows only the list footer's error, not Screen's banner as well.
      query={{ ...feed, isError: feed.isError && !feed.isFetchNextPageError }}
      isEmpty={d => announcementItems(d).length === 0}
      empty={{ icon: 'newspaper', title: t('news.emptyTitle'), message: t('news.emptyBody', copy) }}
      skeleton={{ variant: 'card', count: 3 }}
      scroll={false}
    >
      {d => (
        <FlatList
          testID="news.list"
          data={announcementItems(d)}
          keyExtractor={a => a.id}
          renderItem={({ item }) => (
            <AnnouncementCard
              announcement={item}
              now={now}
              onOpenAttachment={onOpenAttachment}
              onCta={item.cta && knownKeys.has(item.cta.targetScreen) ? onCta : undefined}
              testID={`news.card.${item.id}`}
            />
          )}
          ItemSeparatorComponent={Separator}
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
              <Skeleton variant="card" count={1} testID="news.more" />
            ) : feed.isFetchNextPageError ? (
              <ErrorState
                compact
                error={feed.error}
                onRetry={() => {
                  feed.fetchNextPage();
                }}
                testID="news.moreError"
              />
            ) : undefined
          }
          refreshControl={
            <RefreshControl
              refreshing={feed.isRefetching && !feed.isFetchingNextPage}
              onRefresh={() => {
                feed.refetch();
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
