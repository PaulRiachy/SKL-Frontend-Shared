// Announcement detail (P65, from #10 School news and from notifications). Route `news.detail`, params
// `{ id, announcement? }`. A tap on a card passes the post itself; a notification passes the id only, and the post is
// then looked up in the feed (more pages are loaded until it turns up). The card is the same as in the list, with the
// whole body and no further tap. Attachments open in the shared viewer (`news.viewer`).
import React, { useCallback, useEffect, useMemo } from 'react';
import { ScrollView } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useNavigation, useRoute, type NavigationProp, type ParamListBase, type RouteProp } from '@react-navigation/native';
import type { Announcement } from '../../../api/types/announcements';
import { AnnouncementCard } from '../../../components/domain/AnnouncementCard';
import { EmptyState } from '../../../components/feedback/EmptyState';
import { Screen } from '../../../components/layout/Screen';
import { useNow } from '../../../hooks/useNow';
import { useRole } from '../../../hooks/useRole';
import { useStudentScope } from '../../../hooks/useStudentScope';
import { useTheme } from '../../../theme';
import { openViewer } from '../../materials/viewerRoute';
import { announcementItems, useAnnouncements } from '../api';
import { toViewerItems } from './SchoolNewsScreen';

export interface AnnouncementDetailParams {
  id: string;
  announcement?: Announcement;
}

export function AnnouncementDetailScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const now = useNow();
  const role = useRole();
  const scope = useStudentScope();
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const route = useRoute<RouteProp<{ detail: AnnouncementDetailParams }, 'detail'>>();
  const { id, announcement } = route.params ?? ({} as Partial<AnnouncementDetailParams>);
  const feed = useAnnouncements(role === 'parent' ? { studentId: scope.studentId } : {});
  const found = useMemo(
    () => announcement ?? announcementItems(feed.data).find(a => a.id === id),
    [announcement, feed.data, id],
  );
  // Not in the loaded pages yet: ask for the next one until it shows up or the feed ends.
  const { hasNextPage, isFetchingNextPage, fetchNextPage } = feed;
  useEffect(() => {
    if (!found && hasNextPage && !isFetchingNextPage) {
      fetchNextPage();
    }
  }, [found, hasNextPage, isFetchingNextPage, fetchNextPage]);

  const onOpenAttachment = useCallback(
    (a: Announcement, index: number) => openViewer(navigation, 'news', toViewerItems(a), index),
    [navigation],
  );

  // The feed ended without it (deleted, or not for this child): say so instead of a spinner.
  const missing = !found && feed.data !== undefined && !hasNextPage && !isFetchingNextPage;
  if (missing) {
    return (
      <Screen testID="newsDetail" header={{ title: t('news.detail.title'), leading: 'back' }}>
        <EmptyState icon="newspaper" title={t('news.detail.missingTitle')} message={t('news.detail.missingBody')} testID="newsDetail.missing" />
      </Screen>
    );
  }
  return (
    <Screen
      testID="newsDetail"
      header={{ title: t('news.detail.title'), leading: 'back' }}
      query={{ ...feed, data: found }}
      isEmpty={() => false}
      skeleton={{ variant: 'card', count: 1 }}
      scroll={false}
    >
      {(a: Announcement) => (
        <ScrollView contentContainerStyle={{ padding: theme.space.screenPadding }} testID="newsDetail.scroll">
          <AnnouncementCard announcement={a} now={now} onOpenAttachment={onOpenAttachment} testID={`newsDetail.card`} />
        </ScrollView>
      )}
    </Screen>
  );
}
