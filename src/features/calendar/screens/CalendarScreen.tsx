// #07 Calendar (spec-screens #07, prototype S `calendar` @1958 + calGrid/pickDay @2151).
// One request per month (the months either side are prefetched). The month grid (C38) shows a dot per item
// type; tapping a day filters the list under it on the phone ("18 November" + Show all), tapping it again
// clears it. Without a selected day the list is "Upcoming" (from today on in this month, all of a future
// month) or "Events this month" for a past month. Rows (C39) with a homework or an exam open that screen.
// Role-neutral: students and parents (the active child, C24) pass a studentId, teachers get their own calendar.
import React, { useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useNavigation, type NavigationProp, type ParamListBase } from '@react-navigation/native';
import type { CalendarItem, CalendarRange } from '../../../api/types/calendar';
import { EventRow } from '../../../components/data-display/EventRow';
import { MonthCalendar } from '../../../components/data-display/MonthCalendar';
import { SectionHeader } from '../../../components/data-display/SectionHeader';
import { ErrorState } from '../../../components/feedback/ErrorState';
import { Skeleton } from '../../../components/feedback/Skeleton';
import { Screen, type ScreenQuery } from '../../../components/layout/Screen';
import { Card } from '../../../components/primitives/Card';
import { Text } from '../../../components/primitives/Text';
import { useLastShown } from '../../../hooks/useLastShown';
import { useNow } from '../../../hooks/useNow';
import { useRole } from '../../../hooks/useRole';
import { useStudentScope, withChildName } from '../../../hooks/useStudentScope';
import { useLanguage } from '../../../i18n/I18nProvider';
import { useDrawerKeys } from '../../../navigation/drawerKeys';
import { openDrawerKey } from '../../../navigation/openDrawerKey';
import { useTheme } from '../../../theme';
import { beirutDay, formatDay } from '../../../utils/dates';
import { useCalendarMonth } from '../api';
import { addMonths, inMonth, listFor, monthOf, typesByDate, type MonthKey } from '../month';

/** Where a row leads (drawer key + params, ADR-030); none for the other types. Fees and meetings: parents' rows. */
function targetOf(item: CalendarItem): { key: string; hint: string; params?: Record<string, string> } | undefined {
  if (item.type === 'deadline' && item.homeworkId) {
    return { key: 'homework', hint: 'calendar.openHomework', params: { homeworkId: item.homeworkId } };
  }
  if (item.type === 'exam') {
    return { key: 'examTimetable', hint: 'calendar.openExams' };
  }
  if (item.type === 'feeDue') {
    return { key: 'fees', hint: 'calendar.openFees' };
  }
  if (item.type === 'meetingBooked') {
    return { key: 'meetings', hint: 'calendar.openMeetings' };
  }
  return undefined;
}

export function CalendarScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const { language } = useLanguage();
  const role = useRole();
  const scope = useStudentScope();
  const { studentId } = scope;
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const knownKeys = useDrawerKeys();
  const now = useNow();
  const today = beirutDay(now);

  const [month, setMonth] = useState<MonthKey>(() => monthOf(today));
  const [selected, setSelected] = useState<string | null>(null);
  const calendar = useCalendarMonth(studentId, month, { asTeacher: role === 'teacher' });
  // A week or month that fails (offline) says so under the arrows: the strip or grid stays, to go back.
  const loaded = calendar.isPlaceholderData ? undefined : calendar.data;
  const lastShown = useLastShown(loaded, studentId);
  const shown = calendar.data ?? lastShown;
  const query: ScreenQuery<CalendarRange> = {
    data: shown,
    error: calendar.error,
    isError: calendar.isError && (!!loaded || !shown),
    isFetching: calendar.isFetching,
    dataUpdatedAt: calendar.dataUpdatedAt,
    refetch: () => calendar.refetch(),
  };

  const changeMonth = (direction: -1 | 1) => {
    setSelected(null);
    setMonth(m => addMonths(m, direction));
  };

  return (
    <Screen
      testID="calendar"
      header={{ title: t('calendar.title'), subtitle: withChildName(scope) }}
      query={query}
      skeleton={{ variant: 'card', count: 2 }}
    >
      {(data: CalendarRange) => {
        // keepPreviousData keeps the last month on screen while the next one loads: its items must not
        // leak into the new month, and "no events" must not be said for a month we don't have yet. Until
        // it arrives the list shows a skeleton; if it fails, a compact error under the grid says so.
        const pending = !loaded;
        const items = pending ? [] : data.items.filter(i => inMonth(i, month));
        const list = listFor(items, month, today, selected);
        const heading =
          list.mode === 'day' && selected
            ? formatDay(selected, language, 'dayMonth')
            : t(list.mode === 'month' ? 'calendar.thisMonth' : 'calendar.upcoming');
        const emptyText =
          list.mode === 'day' && selected
            ? t('calendar.noEventsOn', { day: formatDay(selected, language, 'dayMonth') })
            : t(list.mode === 'month' ? 'calendar.noEventsMonth' : 'calendar.noUpcoming');

        return (
          <View style={{ gap: theme.space[4] }}>
            <MonthCalendar
              testID="calendar.grid"
              month={month}
              today={today}
              eventsByDate={typesByDate(items)}
              value={selected}
              onChange={setSelected}
              onMonthChange={changeMonth}
            />
            <View style={{ gap: theme.space[3] }}>
              <SectionHeader
                title={heading}
                testID="calendar.listTitle"
                action={
                  list.mode === 'day'
                    ? {
                        label: t('calendar.showAll'),
                        accessibilityLabel: t('calendar.showAllLabel'),
                        onPress: () => setSelected(null),
                        testID: 'calendar.showAll',
                      }
                    : undefined
                }
              />
              {pending ? (
                calendar.isError ? (
                <ErrorState
                  compact
                  error={calendar.error}
                  onRetry={() => {
                    calendar.refetch();
                  }}
                  retrying={calendar.isFetching}
                  testID="calendar.monthError"
                />
              ) : (
                <Skeleton variant="list" count={3} testID="calendar.listSkeleton" />
              )
              ) : list.items.length === 0 ? (
                <Card testID="calendar.empty">
                  <Text variant="bodySmall" color="textMuted" align="center">
                    {emptyText}
                  </Text>
                </Card>
              ) : (
                <View style={{ gap: theme.space[2] }} testID="calendar.list">
                  {list.items.map((item, i) => {
                    const target = targetOf(item);
                    const canOpen = !!target && knownKeys.has(target.key);
                    return (
                      <EventRow
                        key={`${item.date}.${item.type}.${i}`}
                        testID={`calendar.item.${item.date}.${i}`}
                        date={item.date}
                        title={item.title}
                        type={item.type}
                        endDate={item.endDate ?? undefined}
                        category={item.category ?? undefined}
                        location={item.location ?? undefined}
                        start={item.start ?? undefined}
                        end={item.end ?? undefined}
                        subtitle={role === 'parent' ? item.studentFirstName ?? undefined : undefined}
                        onPress={canOpen && target ? () => openDrawerKey(navigation, target.key, target.params) : undefined}
                        accessibilityHint={canOpen && target ? t(target.hint) : undefined}
                      />
                    );
                  })}
                </View>
              )}
            </View>
          </View>
        );
      }}
    </Screen>
  );
}
