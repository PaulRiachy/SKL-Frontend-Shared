// #06 Timetable (spec-screens #06, prototype S `timetable` @1765 + ttPick @873, gallery shot-s-timetable).
// One week per request (cached 1 h); the Mon–Fri chips filter on the phone, today selected by default
// (Asia/Beirut). Under the chips: "Mon 16 Nov · 07:50–14:20" and a Today tag. Then the day's periods
// (C40 TimelineRow) with break dividers (C41). On today, the running lesson is "Now" and earlier ones are
// dimmed (spec: "Now" computed in Asia/Beirut). Online lessons get Join (opens the joinUrl). On a weekend it
// shows the next school week. Teachers get their own week (className per period). Parents get the active
// child's week.
import React, { useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useNavigation, type NavigationProp, type ParamListBase } from '@react-navigation/native';
import type { TimetableDay, TimetableLesson, TimetableWeek } from '../../../api/types/timetable';
import { BreakDivider } from '../../../components/data-display/BreakDivider';
import { TimelineRow } from '../../../components/domain/TimelineRow';
import { EmptyState } from '../../../components/feedback/EmptyState';
import { DayChips } from '../../../components/inputs/DayChips';
import { Screen } from '../../../components/layout/Screen';
import { useToast } from '../../../components/overlays/Toast';
import { Text } from '../../../components/primitives/Text';
import { useNow } from '../../../hooks/useNow';
import { useCopyContext, useRole } from '../../../hooks/useRole';
import { useStudentScope, withChildName } from '../../../hooks/useStudentScope';
import { useLanguage } from '../../../i18n/I18nProvider';
import { useDrawerKeys } from '../../../navigation/drawerKeys';
import { useTheme } from '../../../theme';
import { addSchoolDays, beirutDay, formatDay, formatTime, formatTimeRange } from '../../../utils/dates';
import { useTimetableWeek } from '../api';
import { lessonStatusAt, schoolWeekStart } from '../today';

export function TimetableScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const { language } = useLanguage();
  const role = useRole();
  const scope = useStudentScope();
  const { studentId } = scope;
  const copy = useCopyContext();
  const toast = useToast();
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const knownKeys = useDrawerKeys();
  const now = useNow();
  const today = beirutDay(now);
  const weekStart = schoolWeekStart(today);
  const asTeacher = role === 'teacher';
  const timetable = useTimetableWeek(studentId, weekStart, { asTeacher });

  const weekDays = Array.from({ length: 5 }, (_, i) => addSchoolDays(weekStart, i));
  // A pick belongs to its week: when the week rolls over (the screen stays mounted, useNow ticks), the
  // default (today, or Monday) takes over again.
  const [pick, setPick] = useState<{ week: string; date: string } | null>(null);
  const day =
    pick && pick.week === weekStart && weekDays.includes(pick.date)
      ? pick.date
      : weekDays.includes(today)
        ? today
        : weekStart;

  const join = (url: string) => {
    toast.show({ message: t('timetable.joining') });
    Linking.openURL(url).catch(() => toast.show({ message: t('timetable.joinFailed'), tone: 'error' }));
  };

  const openCalendar = knownKeys.has('calendar')
    ? [
        {
          icon: 'calendar' as const,
          onPress: () => navigation.navigate('calendar'),
          accessibilityLabel: t('timetable.openCalendar'),
          testID: 'timetable.calendar',
        },
      ]
    : [];

  return (
    <Screen
      testID="timetable"
      header={{ title: t('timetable.title'), subtitle: withChildName(scope), actions: openCalendar }}
      query={timetable}
      isEmpty={(w: TimetableWeek) => w.days.every(d => d.periods.length === 0)}
      empty={{ icon: 'calendar-days', title: t('timetable.weekEmptyTitle'), message: t('timetable.weekEmptyBody', copy) }}
      skeleton={{ variant: 'list', count: 6 }}
    >
      {(week: TimetableWeek) => {
        const current: TimetableDay | undefined = week.days.find(d => d.date === day);
        const isToday = day === today;
        const nowHHmm = formatTime(now);
        return (
          <View style={{ gap: theme.space[3] }}>
            <DayChips
              testID="timetable.days"
              days={weekDays.map(date => ({
                date,
                label: formatDay(date, language, 'weekdayShort'),
                accessibilityLabel: formatDay(date, language, 'long'),
              }))}
              value={day}
              today={today}
              onChange={date => setPick({ week: weekStart, date })}
              accessibilityLabel={t('timetable.days')}
            />
            <View style={[styles.between, { gap: theme.space[2] }]}>
              <Text variant="bodySmall" weight={600} color="textMuted" testID="timetable.dayLine" style={styles.shrink}>
                {t('timetable.dayLine', {
                  day: formatDay(day, language, 'medium'),
                  range: formatTimeRange(week.dayStart, week.dayEnd, language),
                })}
              </Text>
              {isToday ? (
                <View
                  testID="timetable.today"
                  style={{
                    paddingHorizontal: theme.space[2],
                    paddingVertical: theme.space[1],
                    borderRadius: theme.radius.pill,
                    backgroundColor: theme.colors.accentSoft,
                  }}
                >
                  <Text variant="caption" weight={700} color="accent">
                    {t('common.today')}
                  </Text>
                </View>
              ) : null}
            </View>

            {!current || current.periods.length === 0 ? (
              <EmptyState
                icon="calendar-days"
                title={t('timetable.noClassesTitle')}
                message={t('timetable.noClassesBody')}
                testID="timetable.dayEmpty"
              />
            ) : (
              <View style={{ gap: theme.space[2] }}>
                {current.periods.map(p =>
                  p.type === 'break' ? (
                    <BreakDivider
                      key={`b${p.start}`}
                      time={p.start}
                      label={p.label ?? t('timetable.break')}
                      testID={`timetable.break.${p.start}`}
                    />
                  ) : (
                    <LessonRow
                      key={`p${p.period}${p.className ? `-${p.className}` : ''}`}
                      lesson={p}
                      status={isToday ? lessonStatusAt(p, nowHHmm) : 'upcoming'}
                      onJoin={join}
                      onlineLabel={t('timetable.onlineClass')}
                    />
                  ),
                )}
              </View>
            )}
          </View>
        );
      }}
    </Screen>
  );
}

function LessonRow({
  lesson,
  status,
  onJoin,
  onlineLabel,
}: {
  lesson: TimetableLesson;
  status: 'past' | 'now' | 'upcoming';
  onJoin: (url: string) => void;
  onlineLabel: string;
}) {
  const person = lesson.teacher ?? lesson.className ?? undefined;
  // Only the student joins: a parent sees the "Online class" line and the Now tag (prototype P `timetable` @2821).
  const canJoin = useRole() !== 'parent';
  return (
    <TimelineRow
      // A teacher can have two classes in one period: the class name keeps the testID unique.
      testID={`timetable.row.P${lesson.period}${lesson.className ? `.${lesson.className}` : ''}`}
      start={lesson.start}
      end={lesson.end}
      period={lesson.period}
      subject={lesson.subject}
      code={lesson.code}
      room={lesson.online ? undefined : lesson.room ?? undefined}
      person={lesson.online ? [onlineLabel, person].filter(Boolean).join(' · ') : person}
      timeOutside
      now={status === 'now'}
      past={status === 'past'}
      joinUrl={canJoin && lesson.online ? lesson.joinUrl ?? undefined : undefined}
      onJoin={onJoin}
    />
  );
}

const styles = StyleSheet.create({
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  shrink: { flexShrink: 1 },
});
