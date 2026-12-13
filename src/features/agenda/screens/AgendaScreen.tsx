// #22 Agenda (spec-screens #22, prototype S `agenda` @1936 + agDayHTML @1053, gallery shot-s-agenda).
// Student, read-only: "Week of 16 Nov", the intro line, the WeekStrip (C24) with signed / not signed /
// upcoming dots and arrows (one request per week, the weeks either side prefetched), then the selected day:
// "Today · Mon 16 Nov" + its status, the day's sections (C56) and the parent signature block. Students see
// who signed and when, never the parent's note (the API leaves it out). It opens on today (a weekend shows
// Friday), or on the `date` route param (Home's agenda card). A covered lesson with materials opens Class
// materials; a homework row opens Homework (when those screens exist in the drawer).
// Parents get the same screen with signing in C24.
import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useNavigation, useRoute, type NavigationProp, type ParamListBase, type RouteProp } from '@react-navigation/native';
import { useQueryClient } from '@tanstack/react-query';
import { getFileUrl } from '../../../api/files';
import { qk } from '../../../api/queryKeys';
import type { AgendaDay, AgendaWeek } from '../../../api/types/agenda';
import { useAuth } from '../../../auth/AuthProvider';
import { AgendaDayCard, AgendaSignature } from '../../../components/domain/AgendaDayCard';
import { ErrorState } from '../../../components/feedback/ErrorState';
import { Skeleton } from '../../../components/feedback/Skeleton';
import { WeekStrip } from '../../../components/inputs/WeekStrip';
import { Screen, type ScreenQuery } from '../../../components/layout/Screen';
import { Card } from '../../../components/primitives/Card';
import { Icon } from '../../../components/primitives/Icon';
import { StatusBadge, type StatusTone } from '../../../components/primitives/StatusBadge';
import { Text } from '../../../components/primitives/Text';
import { useLastShown } from '../../../hooks/useLastShown';
import { useNow } from '../../../hooks/useNow';
import { useLanguage } from '../../../i18n/I18nProvider';
import { useDrawerKeys } from '../../../navigation/drawerKeys';
import { openDrawerKey } from '../../../navigation/openDrawerKey';
import { useLargeText } from '../../../hooks/useLargeText';
import { useTheme } from '../../../theme';
import { addSchoolDays, beirutDay, formatDay, isSchoolDate, weekdayIndex, weekOf } from '../../../utils/dates';
import { useAgendaWeek, useSignatureImage } from '../api';

type AgendaParams = { agenda: { date?: string } | undefined };

const statusTone: Record<AgendaDay['status'], StatusTone> = {
  signed: 'success',
  unsigned: 'warning',
  upcoming: 'neutral',
};

/** A school day to open on: the day itself, or the Friday before a weekend. */
export function agendaDayFor(date: string): string {
  const wd = weekdayIndex(date);
  return wd > 4 ? addSchoolDays(date, 4 - wd) : date;
}

function hasEntries(day: AgendaDay): boolean {
  return day.periods.length + day.homeworkGiven.length + day.homeworkDue.length + day.notes.length + day.remarks.length > 0;
}

function DaySignature({ day }: { day: AgendaDay }) {
  const qc = useQueryClient();
  const fileId = day.signature?.imageFileId;
  const image = useSignatureImage(fileId);
  return (
    <AgendaSignature
      status={day.status}
      signature={day.signature ?? undefined}
      imageUri={image.data?.url}
      imageError={image.error ?? undefined}
      onRetryImage={() => {
        if (!fileId || !image.data) {
          image.refetch();
          return;
        }
        // There was a link and the picture still failed: refetch would give the same one from the cache.
        getFileUrl(fileId, { force: true })
          .then(fresh => qc.setQueryData(qk.files.url(fileId), fresh))
          .catch(() => undefined);
      }}
      testID="agenda.signature"
    />
  );
}

export function AgendaScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { user } = useAuth();
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const route = useRoute<RouteProp<AgendaParams, 'agenda'>>();
  const knownKeys = useDrawerKeys();
  const today = beirutDay(useNow());
  const large = useLargeText();

  const asked = route.params?.date;
  const [selected, setSelected] = useState<string>(() => agendaDayFor(asked && isSchoolDate(asked) ? asked : today));
  // Opened again from Home with another day while mounted: follow it.
  useEffect(() => {
    if (asked && isSchoolDate(asked)) {
      setSelected(agendaDayFor(asked));
      // So the same day can be asked for again.
      navigation.setParams({ date: undefined });
    }
  }, [asked, navigation]);
  const week = weekOf(selected).start;
  const agenda = useAgendaWeek(user?.studentId, week);
  // A week or month that fails (offline) says so under the arrows: the strip or grid stays, to go back.
  const loaded = agenda.isPlaceholderData ? undefined : agenda.data;
  const lastShown = useLastShown(loaded, user?.studentId ?? undefined);
  const shown = agenda.data ?? lastShown;
  const query: ScreenQuery<AgendaWeek> = {
    data: shown,
    error: agenda.error,
    isError: agenda.isError && (!!loaded || !shown),
    isFetching: agenda.isFetching,
    dataUpdatedAt: agenda.dataUpdatedAt,
    refetch: () => agenda.refetch(),
  };

  const moveWeek = (direction: -1 | 1) => {
    const monday = addSchoolDays(week, 7 * direction);
    // Keep the weekday; the current week opens on today.
    const next = addSchoolDays(monday, weekdayIndex(selected));
    setSelected(weekOf(today).start === monday ? agendaDayFor(today) : next);
  };

  const openLesson =
    knownKeys.has('materials') ? (lessonId: string) => openDrawerKey(navigation, 'materials', { lessonId }) : undefined;
  const openHomework =
    knownKeys.has('homework') ? (homeworkId: string) => openDrawerKey(navigation, 'homework', { homeworkId }) : undefined;

  return (
    <Screen
      testID="agenda"
      header={{ title: t('agenda.title'), subtitle: t('agenda.subtitle', { date: formatDay(week, language, 'short') }) }}
      query={query}
      skeleton={{ variant: 'card', count: 3 }}
    >
      {(data: AgendaWeek) => {
        // The last week stays while the next loads (or fails); its days must not show as this week's.
        const pending = !loaded;
        const day = pending ? undefined : data.days.find(d => d.date === selected);
        const statusByDate = pending ? {} : Object.fromEntries(data.days.map(d => [d.date, d.status]));
        const isToday = selected === today;
        const dayTitle = isToday
          ? t('agenda.dayTitleToday', { day: formatDay(selected, language, 'medium') })
          : formatDay(selected, language, 'medium');

        return (
          <View style={{ gap: theme.space[4] }}>
            <Text variant="bodySmall" color="textMuted" testID="agenda.intro">
              {t('agenda.intro')}
            </Text>
            <WeekStrip
              testID="agenda.week"
              weekOf={week}
              value={selected}
              today={today}
              statusByDate={statusByDate}
              onChange={setSelected}
              onPrevWeek={() => moveWeek(-1)}
              onNextWeek={() => moveWeek(1)}
            />
            <View style={[large ? null : styles.row, { gap: theme.space[2] }]}>
              <Text variant="title2" weight={800} style={large ? null : styles.grow} accessibilityRole="header" accessibilityLiveRegion="polite" testID="agenda.dayTitle">
                {dayTitle}
              </Text>
              {day ? (
                <StatusBadge label={t(`agenda.status.${day.status}`)} tone={statusTone[day.status]} testID="agenda.dayStatus" />
              ) : null}
            </View>
            {pending ? (
              agenda.isError ? (
                <ErrorState
                  compact
                  error={agenda.error}
                  onRetry={() => {
                    agenda.refetch();
                  }}
                  retrying={agenda.isFetching}
                  testID="agenda.weekError"
                />
              ) : (
                <Skeleton variant="card" count={2} testID="agenda.daySkeleton" />
              )
            ) : !day || !hasEntries(day) ? (
              <Card testID="agenda.nothingYet">
                <View style={[styles.center, { gap: theme.space[2], paddingVertical: theme.space[4] }]}>
                  <Icon name="notebook-tabs" size={theme.layout.iconSize} color="textMuted" />
                  <Text variant="body" weight={700} align="center">
                    {t('agenda.nothingYet')}
                  </Text>
                  <Text variant="bodySmall" color="textMuted" align="center">
                    {t('agenda.nothingYetBody')}
                  </Text>
                </View>
              </Card>
            ) : (
              <>
                <AgendaDayCard day={day} onOpenLesson={openLesson} onOpenHomework={openHomework} testID="agenda.day" />
                <DaySignature day={day} />
              </>
            )}
          </View>
        );
      }}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  grow: { flex: 1 },
  center: { alignItems: 'center' },
});
