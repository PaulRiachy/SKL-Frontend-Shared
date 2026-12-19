// #27 Class materials (spec-screens #27, prototype S `materials` @1928). Three tabs:
// - By lesson: the missed-class card (one per absent day), then lesson cards grouped by day ("Today · Mon 16 Nov"),
//   20 lessons per page; older pages load when the list nears its end (`before` cursor).
// - Revision: one card per subject (past papers, summaries, study resources).
// - Textbooks: the intro line and one card with the CRDP sample books.
// Subject chips ("All" + the tab's subjects) filter on the server (`subjectId`). A row opens the Material
// viewer (#28) with the tab's files as "Next attachment"; a link opens the link sheet (view recorded on tap).
// The `lessonId` route param (Agenda) and a missed-lesson tap jump to a lesson card and highlight it.
// Parents get the same screen for the active child (C24).
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useNavigation, useRoute, type NavigationProp, type ParamListBase, type RouteProp } from '@react-navigation/native';
import { lessonKey } from '../lessonKey';
import type { MaterialItem, MaterialLessonGroup, MaterialsResponse, MaterialsView } from '../../../api/types/materials';
import { LessonGroupCard } from '../../../components/domain/LessonGroupCard';
import { MissedClassCard } from '../../../components/domain/MissedClassCard';
import { EmptyState } from '../../../components/feedback/EmptyState';
import { ErrorState } from '../../../components/feedback/ErrorState';
import { Skeleton } from '../../../components/feedback/Skeleton';
import { useDelayedFlag } from '../../../hooks/useDelayedFlag';
import { Screen, type ScreenQuery, type ScrollViewHandle } from '../../../components/layout/Screen';
import { Card } from '../../../components/primitives/Card';
import { FilterChips } from '../../../components/primitives/FilterChips';
import { SegmentedControl } from '../../../components/primitives/SegmentedControl';
import { Text } from '../../../components/primitives/Text';
import { useLastShown } from '../../../hooks/useLastShown';
import { useNow } from '../../../hooks/useNow';
import { useCopyContext } from '../../../hooks/useRole';
import { useStudentScope, withChildName } from '../../../hooks/useStudentScope';
import { useLanguage } from '../../../i18n/I18nProvider';
import { useTheme } from '../../../theme';
import { beirutDay, formatDay } from '../../../utils/dates';
import { itemsInOrder, mergePages, useMarkViewed, useMaterials } from '../api';
import { LESSON_DETAIL_ROUTE } from './LessonDetailScreen';
import { useRole } from '../../../hooks/useRole';
import { LinkSheet } from '../components/LinkSheet';
import { MaterialRowItem } from '../components/MaterialRowItem';
import { openViewer, toViewerItem, type ViewerItem } from '../viewerRoute';

type MaterialsParams = { materials: { lessonId?: string } | undefined };

const TABS: MaterialsView[] = ['lessons', 'revision', 'textbooks'];
const ALL = 'all';
const HIGHLIGHT_MS = 1600;
type ViewHandle = React.ComponentRef<typeof View>;

function isEmptyResponse(view: MaterialsView, d: MaterialsResponse): boolean {
  switch (view) {
    case 'lessons':
      // Missed-class cards can stand alone (subject filter): the empty message then sits under them.
      return (d.groups ?? []).length === 0;
    case 'revision':
      return (d.items ?? []).length === 0;
    default:
      return (d.items ?? []).length === 0;
  }
}

/** Lesson groups by day, newest first (the server's order). */
function byDay(groups: MaterialLessonGroup[]): { date: string; groups: MaterialLessonGroup[] }[] {
  const days: { date: string; groups: MaterialLessonGroup[] }[] = [];
  for (const g of groups) {
    const last = days[days.length - 1];
    if (last && last.date === g.date) {
      last.groups.push(g);
    } else {
      days.push({ date: g.date, groups: [g] });
    }
  }
  return days;
}

export function MaterialsScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const { language } = useLanguage();
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const route = useRoute<RouteProp<MaterialsParams, 'materials'>>();
  const today = beirutDay(useNow());
  const scope = useStudentScope();
  const { studentId } = scope;
  const copy = useCopyContext();
  const [tab, setTab] = useState<MaterialsView>('lessons');
  const [subject, setSubject] = useState<string>(ALL);
  const [linkItem, setLinkItem] = useState<MaterialItem | null>(null);
  const [highlight, setHighlight] = useState<string | null>(null);
  const markViewed = useMarkViewed();
  const role = useRole();
  // P34: the student's lesson card opens the lesson detail (a route of the student's materials stack).
  const openLesson = (lesson: MaterialLessonGroup) => navigation.navigate(LESSON_DETAIL_ROUTE, { lesson });

  const feed = useMaterials(studentId, tab, subject === ALL ? undefined : subject);
  const merged = useMemo(() => mergePages(feed.data), [feed.data]);
  const lastShown = useLastShown(feed.isPlaceholderData ? undefined : merged, studentId);
  const shown = merged ?? lastShown;
  /** The page on screen is the chosen tab's own. */
  const fresh = !!merged && !feed.isPlaceholderData;
  const query: ScreenQuery<MaterialsResponse> = {
    data: shown,
    error: feed.error,
    // Once a page has been shown, a tab that fails says so under the tabs, so the student can go back (ADR-024).
    // A failed older page says so at the end of the list.
    isError: feed.isError && !feed.isFetchNextPageError && (!!merged || !shown),
    isFetching: feed.isFetching,
    dataUpdatedAt: feed.dataUpdatedAt,
    refetch: () => feed.refetch(),
  };

  // A subject the new tab doesn't have goes back to "All" (prototype setMatTab).
  const available = shown?.availableSubjects;
  useEffect(() => {
    if (subject !== ALL && available && !available.some(s => s.subjectId === subject)) {
      setSubject(ALL);
    }
  }, [available, subject]);

  // Jump to a lesson card: from the Agenda (route param) or a missed-lesson tap. The card is measured when it is
  // needed: its place depends on everything above it (tabs, chips, missed cards, text size).
  const scrollRef = useRef<ScrollViewHandle>(null);
  const bodyRef = useRef<ViewHandle>(null);
  const lessonRefs = useRef<Record<string, ViewHandle | null>>({});
  const jumpTo = useCallback((lessonId: string) => {
    const body = bodyRef.current;
    if (body) {
      // The body starts one screen padding down, which stays as the gap above the card.
      lessonRefs.current[lessonId]?.measureLayout(body, (_x, y) => scrollRef.current?.scrollTo({ y, animated: true }));
    }
    setHighlight(lessonId);
  }, []);
  const asked = route.params?.lessonId;
  useEffect(() => {
    if (asked) {
      setTab('lessons');
      setSubject(ALL);
    }
  }, [asked]);
  // The jump waits for the lessons, however long they take, and also works when they were already on screen.
  useEffect(() => {
    if (!asked || !fresh || tab !== 'lessons' || subject !== ALL) {
      return;
    }
    const found = !!merged?.groups?.some(g => lessonKey(g) === asked);
    if (found) {
      jumpTo(asked);
    }
    if (found || !feed.isFetching) {
      navigation.setParams({ lessonId: undefined });
    }
  }, [asked, fresh, tab, subject, merged, feed.isFetching, jumpTo, navigation]);
  useEffect(() => {
    if (!highlight) {
      return undefined;
    }
    const timer = setTimeout(() => setHighlight(null), HIGHLIGHT_MS);
    return () => clearTimeout(timer);
  }, [highlight]);

  const viewerList = useMemo(() => {
    const caption = (m: MaterialItem): string | undefined => {
      const g = merged?.groups?.find(x => x.items.some(i => i.materialId === m.materialId));
      return g ? [g.teacher ?? undefined, g.subject, formatDay(g.date, language, 'medium')].filter(Boolean).join(' · ') : undefined;
    };
    return itemsInOrder(merged)
      .map(m => toViewerItem(m, caption(m)))
      .filter((v): v is ViewerItem => !!v);
  }, [merged, language]);

  const open = (m: MaterialItem) => {
    if (m.kind === 'link') {
      setLinkItem(m);
      return;
    }
    const index = viewerList.findIndex(v => v.materialId === m.materialId);
    openViewer(navigation, 'materials', viewerList, index);
  };

  const row = (m: MaterialItem) => (
    <MaterialRowItem material={m} onOpen={() => open(m)} testID={`materials.item.${m.materialId}`} />
  );

  const chips = useMemo(
    () => [{ key: ALL, label: t('materials.allSubjects') }, ...(available ?? []).map(s => ({ key: s.subjectId, label: s.name }))],
    [available, t],
  );

  const dayHeader = (date: string) =>
    date === today ? t('materials.todayHeader', { date: formatDay(date, language, 'medium') }) : formatDay(date, language, 'medium');

  // Tab or subject switch: keep the old page hidden; a skeleton only after 300 ms (CONVENTIONS).
  const showTabSkeleton = useDelayedFlag(!!shown && !fresh && !feed.isError);

  const lessons = (d: MaterialsResponse) => {
    const groups = d.groups ?? [];
    return (
      <View style={{ gap: theme.space[4] }}>
        {(d.missed ?? []).map(missed => (
          <MissedClassCard
            key={missed.date}
            missed={missed}
            testID={`materials.missed.${missed.date}`}
            onOpen={i => {
              const target = groups.filter(g => g.date === missed.date && g.absent)[i];
              if (target) {
                jumpTo(lessonKey(target));
                // The list jumps but the focus stays: say where it went.
                AccessibilityInfo.announceForAccessibility([target.subject, dayHeader(target.date)].join(', '));
              }
            }}
          />
        ))}
        <View style={{ gap: theme.space[4] }}>
          {byDay(groups).map(day => (
            <View key={day.date} style={{ gap: theme.space[3] }}>
              <Text variant="caption" weight={700} color="textMuted" accessibilityRole="header" testID={`materials.day.${day.date}`}>
                {dayHeader(day.date)}
              </Text>
              {day.groups.map(g => (
                <View
                  key={lessonKey(g)}
                  collapsable={false}
                  ref={node => {
                    lessonRefs.current[lessonKey(g)] = node;
                  }}
                >
                  <LessonGroupCard lesson={g} renderItem={row} onOpen={role === 'student' ? openLesson : undefined} highlighted={highlight === lessonKey(g)} testID={`materials.lesson.${lessonKey(g)}`} />
                </View>
              ))}
            </View>
          ))}
        </View>
        {feed.isFetchingNextPage ? (
          <Text variant="caption" color="textMuted" align="center" testID="materials.loadingMore">
            {t('materials.loadingMore')}
          </Text>
        ) : feed.isFetchNextPageError ? (
          <ErrorState
            compact
            error={feed.error}
            onRetry={() => {
              feed.fetchNextPage().catch(() => undefined);
            }}
            testID="materials.moreError"
          />
        ) : null}
      </View>
    );
  };

  return (
    <>
      <Screen
        testID="materials"
        header={{ title: t('materials.title'), subtitle: withChildName(scope) }}
        query={query}
        skeleton={{ variant: 'card', count: 3 }}
        scrollRef={scrollRef}
        onEndReached={() => {
          if (tab === 'lessons' && feed.hasNextPage && !feed.isFetchingNextPage && !feed.isFetchNextPageError) {
            feed.fetchNextPage().catch(() => undefined);
          }
        }}
      >
        {(d: MaterialsResponse) => (
          <View ref={bodyRef} collapsable={false} style={{ gap: theme.space[4] }}>
            <Text variant="bodySmall" color="textMuted" testID="materials.intro">
              {t('materials.intro', { ...copy, name: scope.firstName ?? '' })}
            </Text>
            <SegmentedControl
              segments={TABS.map(key => ({ key, label: t(`materials.tabs.${key}`) }))}
              value={tab}
              onChange={setTab}
              testID="materials.tabs"
            />
            <View style={{ marginHorizontal: -theme.space.screenPadding }}>
              <FilterChips options={chips} value={subject} onChange={setSubject} accessibilityLabel={t('materials.subjectsLabel')} testID="materials.chips" />
            </View>
            {!merged && feed.isError ? (
              <ErrorState
                compact
                error={feed.error}
                onRetry={() => {
                  feed.refetch();
                }}
                retrying={feed.isFetching}
                testID="materials.tabError"
              />
            ) : null}
            {showTabSkeleton ? <Skeleton variant="card" count={2} testID="materials.tabSkeleton" /> : null}
            {fresh && tab === 'lessons' ? lessons(d) : null}
            {fresh && tab === 'revision' && (d.items ?? []).length > 0 ? (
              <View style={{ gap: theme.space[4] }}>
                <Card tone="accentSoft" testID="materials.revisionIntro">
                  <Text variant="body" weight={800}>
                    {t('materials.revisionTitle')}
                  </Text>
                  <Text variant="bodySmall" color="textMuted">
                    {t('materials.revisionBody')}
                  </Text>
                </Card>
                <Card testID="materials.revision">
                  {(d.items ?? []).map((m, i) => (
                    <View key={m.materialId} style={i > 0 ? { borderTopWidth: theme.layout.hairline, borderTopColor: theme.colors.border } : undefined}>
                      {row(m)}
                    </View>
                  ))}
                </Card>
              </View>
            ) : null}
            {fresh && tab === 'textbooks' && (d.items ?? []).length > 0 ? (
              <View style={{ gap: theme.space[3] }}>
                <Text variant="bodySmall" color="textMuted">
                  {t('materials.textbooksIntro', copy)}
                </Text>
                <Card testID="materials.textbooks">
                  {(d.items ?? []).map((m, i) => (
                    <View key={m.materialId} style={i > 0 ? { borderTopWidth: theme.layout.hairline, borderTopColor: theme.colors.border } : undefined}>
                      {row(m)}
                    </View>
                  ))}
                </Card>
              </View>
            ) : null}
            {fresh && isEmptyResponse(tab, d) ? (
              <EmptyState icon="book-open" title={t('materials.emptyTitle')} message={t('materials.emptyBody', copy)} testID="materials.empty" />
            ) : null}
          </View>
        )}
      </Screen>
      <LinkSheet
        item={linkItem}
        onClose={() => setLinkItem(null)}
        onOpened={m => markViewed(m.materialId)}
      />
    </>
  );
}
