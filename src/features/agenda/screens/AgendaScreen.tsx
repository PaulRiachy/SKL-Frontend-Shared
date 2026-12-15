// #22 Agenda (spec-screens #22, prototype S `agenda` @1936 + agDayHTML @1053, gallery shot-s-agenda).
// Student, read-only: "Week of 16 Nov", the intro line, the WeekStrip (C24) with signed / not signed /
// upcoming dots and arrows (one request per week, the weeks either side prefetched), then the selected day:
// "Today · Mon 16 Nov" + its status, the day's sections (C56) and the parent signature block. Students see
// who signed and when, never the parent's note (the API leaves it out). It opens on today (a weekend shows
// Friday), or on the `date` route param (Home's agenda card). A covered lesson with materials opens Class
// materials; a homework row opens Homework (when those screens exist in the drawer).
// Parents (C24): the child's days, "2 days to sign" on top (a tap opens the first one) and their own note.
// C25: Sign on an unsigned day, "Sign all" when several past days wait (#23), View signature on a signed one (#24).
import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useNavigation, useRoute, type NavigationProp, type ParamListBase, type RouteProp } from '@react-navigation/native';
import type { AgendaDay, AgendaWeek } from '../../../api/types/agenda';
import { AgendaDayCard, AgendaSignature } from '../../../components/domain/AgendaDayCard';
import { Callout } from '../../../components/feedback/Callout';
import { ErrorState } from '../../../components/feedback/ErrorState';
import { Skeleton } from '../../../components/feedback/Skeleton';
import { WeekStrip } from '../../../components/inputs/WeekStrip';
import { Screen, type ScreenQuery } from '../../../components/layout/Screen';
import { Button } from '../../../components/primitives/Button';
import { Card } from '../../../components/primitives/Card';
import { Icon } from '../../../components/primitives/Icon';
import { StatusBadge, type StatusTone } from '../../../components/primitives/StatusBadge';
import { Text } from '../../../components/primitives/Text';
import { useLastShown } from '../../../hooks/useLastShown';
import { useNow } from '../../../hooks/useNow';
import { useCopyContext } from '../../../hooks/useRole';
import { useStudentScope, withChildName } from '../../../hooks/useStudentScope';
import { useLanguage } from '../../../i18n/I18nProvider';
import { useDrawerKeys } from '../../../navigation/drawerKeys';
import { openDrawerKey } from '../../../navigation/openDrawerKey';
import { useLargeText } from '../../../hooks/useLargeText';
import { useTheme } from '../../../theme';
import { addSchoolDays, beirutDay, formatDay, isSchoolDate, weekdayIndex, weekOf } from '../../../utils/dates';
import { useAgendaWeek, useSignaturePicture } from '../api';
import { SignAgendaSheet, type SignTarget } from '../components/SignAgendaSheet';
import { ViewSignatureSheet } from '../components/ViewSignatureSheet';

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

/** Days listed on the banner; the rest is "+3 more". */
const MAX_DATES = 3;

/** Parents: the past days without a signature, oldest first. */
function DaysToSign({ dates, onOpen, onSignAll }: { dates: string[]; onOpen: (date: string) => void; onSignAll: () => void }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { language } = useLanguage();
  if (dates.length === 0) {
    return null;
  }
  const listed = dates.slice(0, MAX_DATES).map(d => formatDay(d, language, 'medium'));
  if (dates.length > MAX_DATES) {
    listed.push(t('agenda.toSignMore', { count: dates.length - MAX_DATES }));
  }
  return (
    <View style={{ gap: theme.space[2] }}>
      <Callout
        tone="warning"
        icon="signature"
        title={t('agenda.toSign', { count: dates.length })}
        text={listed.join(' · ')}
        onPress={() => onOpen(dates[0])}
        trailing={<Icon name="chevron-right" color="textMuted" />}
        accessibilityHint={t('agenda.toSignHint')}
        testID="agenda.toSign"
      />
      {/* One day: "Sign"; several: "Sign all (n)" (prototype P banner @2636). */}
      <Button
        variant="secondary"
        icon="signature"
        label={dates.length > 1 ? t('agenda.sign.all', { count: dates.length }) : t('agenda.sign.action')}
        onPress={onSignAll}
        testID={dates.length > 1 ? 'agenda.signAll' : 'agenda.signOne'}
      />
    </View>
  );
}

function DaySignature({
  day,
  unsignedText,
  today = false,
  onSign,
  onView,
}: {
  day: AgendaDay;
  unsignedText?: string;
  /** The page of today: "Sign today" (prototype P @2656). */
  today?: boolean;
  /** Parents. */
  onSign?: () => void;
  onView?: () => void;
}) {
  const { t } = useTranslation();
  const picture = useSignaturePicture(day.signature?.imageFileId);
  return (
    <AgendaSignature
      status={day.status}
      unsignedText={unsignedText}
      signature={day.signature ?? undefined}
      imageUri={picture.uri}
      imageError={picture.error}
      onRetryImage={picture.retry}
      onView={onView}
      action={onSign ? <Button icon="signature" label={t(today ? 'agenda.sign.today' : 'agenda.sign.action')} onPress={onSign} testID="agenda.sign" /> : undefined}
      testID="agenda.signature"
    />
  );
}

export function AgendaScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const { language } = useLanguage();
  const scope = useStudentScope();
  const { studentId } = scope;
  const copy = useCopyContext();
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const route = useRoute<RouteProp<AgendaParams, 'agenda'>>();
  const knownKeys = useDrawerKeys();
  const today = beirutDay(useNow());
  const large = useLargeText();
  const [toSign, setToSign] = useState<SignTarget | null>(null);
  const [viewed, setViewed] = useState<AgendaDay | null>(null);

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
  const agenda = useAgendaWeek(studentId, week);
  // A week or month that fails (offline) says so under the arrows: the strip or grid stays, to go back.
  const loaded = agenda.isPlaceholderData ? undefined : agenda.data;
  const lastShown = useLastShown(loaded, studentId);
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
    <>
      <Screen
        testID="agenda"
        header={{ title: t('agenda.title'), subtitle: withChildName(scope, t('agenda.subtitle', { date: formatDay(week, language, 'short') })) }}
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
                {t('agenda.intro', { ...copy, name: scope.firstName ?? '' })}
              </Text>
              {scope.childLine ? (
                <DaysToSign
                  dates={data.unsignedDates}
                  onOpen={setSelected}
                  onSignAll={() => setToSign({ dates: data.unsignedDates })}
                />
              ) : null}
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
                  <DaySignature
                    day={day}
                    unsignedText={scope.childLine && isToday ? t('agenda.signTonight') : undefined}
                    today={isToday}
                    onSign={
                      // A page with no lessons can't be signed (422, spec #73).
                      scope.childLine && day.periods.length > 0 ? () => setToSign({ dates: [day.date], periods: day.periods.length }) : undefined
                    }
                    onView={scope.childLine ? () => setViewed(day) : undefined}
                  />
                </>
              )}
            </View>
          );
        }}
      </Screen>
      {studentId && scope.childLine ? (
        <>
          <SignAgendaSheet target={toSign} studentId={studentId} childLine={scope.childLine} onClose={() => setToSign(null)} />
          <ViewSignatureSheet day={viewed} childName={scope.fullName ?? ''} onClose={() => setViewed(null)} />
        </>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  grow: { flex: 1 },
  center: { alignItems: 'center' },
});
