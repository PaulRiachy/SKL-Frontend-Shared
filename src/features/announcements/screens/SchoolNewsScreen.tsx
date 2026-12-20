// #10 School news (spec-screens #10, prototype S `news` @1809, P `news` @2873).
// School and class announcements, newest first, paged (pageSize 20, `total`). Cards show the server text
// as-is. An attachment opens in the Material viewer (`news.viewer`, all the post's files, "Next attachment"
// moves through them); the kind comes from the content type or the file name (ADR-025). A CTA opens its
// drawer key when the app has it, otherwise nothing happens. Parents (C24) pass the active child; teachers
// (C36) get the "Sent by me" tab and the New announcement button.
import React, { useCallback, useEffect, useState } from "react";
import { FlatList, RefreshControl, View } from "react-native";
import { useTranslation } from "react-i18next";
import {
  useNavigation,
  useRoute,
  type NavigationProp,
  type ParamListBase,
  type RouteProp,
} from "@react-navigation/native";
import type { Announcement } from "../../../api/types/announcements";
import { AnnouncementCard } from "../../../components/domain/AnnouncementCard";
import { EmptyState } from "../../../components/feedback/EmptyState";
import { ErrorState } from "../../../components/feedback/ErrorState";
import { Skeleton } from "../../../components/feedback/Skeleton";
import { Screen } from "../../../components/layout/Screen";
import { SegmentedControl } from "../../../components/primitives/SegmentedControl";
import { useNow } from "../../../hooks/useNow";
import { useCopyContext, useRole } from "../../../hooks/useRole";
import { useStudentScope, withChildName } from "../../../hooks/useStudentScope";
import { useTheme } from "../../../theme";
import {
  kindForAttachment,
  openViewer,
  type ViewerItem,
} from "../../materials/viewerRoute";
import { announcementItems, useAnnouncements } from "../api";
import { NewAnnouncementSheet } from "../components/NewAnnouncementSheet";

/** The drawer key whose stack holds this screen's viewer route. */
const DRAWER_KEY = "news";
/** Detail route of the `news` stack (P65). */
export const NEWS_DETAIL_ROUTE = "news.detail";

export function toViewerItems(a: Announcement): ViewerItem[] {
  return a.attachments.map((f) => ({
    fileId: f.fileId,
    title: f.name,
    kind: kindForAttachment(f),
    caption: `${a.by.name} · ${a.title}`,
  }));
}

export function SchoolNewsScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const now = useNow();
  const role = useRole();
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const scope = useStudentScope();
  const copy = useCopyContext();
  // Students and teachers: the server knows their classes. Parents: the active child's.
  // Teachers (C36): "All" = school + their classes; "Sent by me" = their own posts, scheduled ones too.
  const teacher = role === "teacher";
  const [tab, setTab] = useState<"all" | "mine">("all");
  const [composing, setComposing] = useState(false);
  const [composeClassId, setComposeClassId] = useState<string | undefined>();
  // "Announce" on a class (#49) arrives with { compose, classId }: open the sheet on that class, once.
  const route =
    useRoute<
      RouteProp<
        { news: { compose?: boolean; classId?: string; announcementId?: string; id?: string } | undefined },
        "news"
      >
    >();
  const compose = route.params?.compose;
  const paramClassId = route.params?.classId;
  useEffect(() => {
    if (compose && teacher) {
      setComposeClassId(paramClassId);
      setComposing(true);
      navigation.setParams({ compose: undefined, classId: undefined });
    }
  }, [compose, paramClassId, teacher, navigation]);
  // A notification about a post arrives with its id: open the detail once (P65).
  const openId = route.params?.announcementId ?? route.params?.id;
  useEffect(() => {
    if (openId) {
      navigation.setParams({ announcementId: undefined, id: undefined });
      navigation.navigate(NEWS_DETAIL_ROUTE, { id: openId });
    }
  }, [openId, navigation]);
  const mine = teacher && tab === "mine";
  const feed = useAnnouncements(
    role === "parent"
      ? { studentId: scope.studentId }
      : mine
      ? { mine: true }
      : {},
    { keepPrevious: teacher }
  );

  const onOpenAttachment = useCallback(
    (a: Announcement, index: number) =>
      openViewer(navigation, DRAWER_KEY, toViewerItems(a), index),
    [navigation]
  );
  const onOpenPost = useCallback(
    (a: Announcement) => navigation.navigate(NEWS_DETAIL_ROUTE, { id: a.id, announcement: a }),
    [navigation]
  );
  const header = {
    title: t("news.title"),
    subtitle: withChildName(scope, t("news.subtitle")),
    ...(teacher
      ? {
          actions: [
            {
              icon: "plus" as const,
              accessibilityLabel: t("news.new"),
              onPress: () => {
                setComposeClassId(undefined);
                setComposing(true);
              },
              testID: "news.new",
            },
          ],
        }
      : {}),
  };

  // A teacher whose first load of a tab fails keeps the tabs: the error sits in the list (with its own retry), so
  // "All" stays one tap away from a failing "Sent by me". Everyone else gets Screen's full error state.
  const failedFirst = teacher && feed.isError && feed.data === undefined;
  const query = failedFirst
    ? { ...feed, isError: false, data: { pages: [], pageParams: [] } }
    : { ...feed, isError: feed.isError && !feed.isFetchNextPageError };

  return (
    <>
      <Screen
        testID="news"
        header={header}
        // A failed next page shows only the list footer's error, not Screen's banner as well.
        query={query}
        // Teachers keep the list (and its tabs) on screen when empty: the empty text sits in the list.
        isEmpty={teacher ? undefined : (d) => announcementItems(d).length === 0}
        empty={
          teacher
            ? undefined
            : {
                icon: "newspaper",
                title: t("news.emptyTitle"),
                message: t("news.emptyBody", copy),
              }
        }
        skeleton={{ variant: "card", count: 3 }}
        scroll={false}
      >
        {(d) => (
          <FlatList
            initialNumToRender={10}
            windowSize={7}
            testID="news.list"
            data={announcementItems(d)}
            keyExtractor={(a) => a.id}
            renderItem={({ item }) => (
              <AnnouncementCard
                announcement={item}
                now={now}
                onOpenAttachment={onOpenAttachment}
                onPress={onOpenPost}
                testID={`news.card.${item.id}`}
              />
            )}
            ItemSeparatorComponent={Separator}
            ListHeaderComponent={
              teacher ? (
                <View style={{ paddingBottom: theme.space[3] }}>
                  <SegmentedControl
                    segments={[
                      { key: "all", label: t("news.allPosts") },
                      { key: "mine", label: t("news.sentByMe") },
                    ]}
                    value={tab}
                    onChange={setTab}
                    accessibilityLabel={t("news.view")}
                    testID="news.tabs"
                  />
                </View>
              ) : undefined
            }
            ListEmptyComponent={
              failedFirst ? (
                <ErrorState
                  compact
                  error={feed.error}
                  onRetry={() => feed.refetch()}
                  retrying={feed.isFetching}
                  testID="news.error"
                />
              ) : teacher ? (
                <EmptyState
                  icon="newspaper"
                  title={t(mine ? "news.emptyMineTitle" : "news.emptyTitle")}
                  message={t(
                    mine ? "news.emptyMineBody" : "news.emptyBody",
                    copy
                  )}
                  testID="news.empty"
                />
              ) : undefined
            }
            contentContainerStyle={{ padding: theme.space.screenPadding }}
            onEndReachedThreshold={0.4}
            onEndReached={() => {
              // After a failure only Try again asks: the footer changes the height, which fires this again.
              if (
                feed.hasNextPage &&
                !feed.isFetchingNextPage &&
                !feed.isFetchNextPageError
              ) {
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
      {teacher ? (
        <NewAnnouncementSheet
          visible={composing}
          defaultClassId={composeClassId}
          onClose={() => setComposing(false)}
        />
      ) : null}
    </>
  );
}

function Separator() {
  const theme = useTheme();
  return <View style={{ height: theme.space[3] }} />;
}
