// #04 Home, student variant (spec-screens #04, prototype S `home` @1710, gallery shot-s-home).
// Hero (C02): date, "Hi, Omar 👋", class, language, bell with the notifications badge, identity card,
// two KPI tiles (term average, homework due). Then quick access (C05, from CMS `quickAccess` + /badges),
// "Now" (C40, from the timetable: the spec's allowed "Now" exception), the spec `cards[]` (C33), the next
// exam (C34) and "Rest of today" (C40). Everything else in the prototype home (due soon, missing homework,
// report card date, announcements) is not in `home.student` and is deferred (ADR-019).
import React, { useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useNavigation, type NavigationProp, type ParamListBase } from '@react-navigation/native';
import { isAppError } from '../../../api/errors';
import type { StudentHome } from '../../../api/types/home';
import { useAuth } from '../../../auth/AuthProvider';
import { SectionHeader } from '../../../components/data-display/SectionHeader';
import { HeroCard } from '../../../components/data-display/HeroCard';
import { TimelineRow } from '../../../components/domain/TimelineRow';
import { EmptyState } from '../../../components/feedback/EmptyState';
import { ErrorState } from '../../../components/feedback/ErrorState';
import { Skeleton } from '../../../components/feedback/Skeleton';
import { Screen } from '../../../components/layout/Screen';
import { HomeHero } from '../../../components/navigation/HomeHero';
import { initialsOf } from '../../../components/navigation/InitialsAvatar';
import { QuickAccessGrid } from '../../../components/navigation/QuickAccessGrid';
import { LanguageSheet } from '../../../components/overlays/LanguageSheet';
import { Text } from '../../../components/primitives/Text';
import { useNow } from '../../../hooks/useNow';
import { useRole } from '../../../hooks/useRole';
import { useLanguage } from '../../../i18n/I18nProvider';
import { useDrawerKeys } from '../../../navigation/drawerKeys';
import { buildQuickAccessModel } from '../../../navigation/quickAccessModel';
import { useTheme } from '../../../theme';
import { beirutDay, daysBetween, formatDay, formatTime, weekOf } from '../../../utils/dates';
import { formatAverage } from '../../../utils/format';
import { useBadges, useCmsConfig, useProfile } from '../../config/api';
import { PROFILE_ROUTE } from '../../profile/routes';
import { useTimetableWeek } from '../../timetable/api';
import { splitTodayAt, type TodaySplit } from '../../timetable/today';
import { useStudentHome } from '../api';
import { HomeUnavailable } from '../components/HomeUnavailable';
import { useFeatureAvailable } from '../../../api/availability';
import { endpoints } from '../../../api/endpoints';
import { HomeInfoCard, useHomeCardModel } from '../components/HomeInfoCard';

export function StudentHomeScreen() {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const role = useRole();
  const { user } = useAuth();
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const knownKeys = useDrawerKeys();
  const now = useNow();
  const today = beirutDay(now);
  const studentId = user?.studentId;

  const homeAvailable = useFeatureAvailable(endpoints.home.student);
  const home = useStudentHome(studentId);
  const cms = useCmsConfig(role, language);
  const badges = useBadges();
  const profile = useProfile();
  const timetable = useTimetableWeek(studentId, weekOf(now).start);
  const [languageOpen, setLanguageOpen] = useState(false);

  const open = (key: string) => {
    if (knownKeys.has(key)) {
      navigation.navigate(key);
    }
  };

  const noTerm = isAppError(home.error) && home.error.code === 'NO_ACTIVE_TERM';
  const data = home.data;
  const fullName = data?.student.fullName ?? user?.fullName ?? '';
  const firstName = fullName.split(/\s+/)[0] ?? '';
  const className = data?.student.class;
  const school = profile.data?.schoolName;
  const quick = buildQuickAccessModel(cms.data?.quickAccess, knownKeys, badges.data);

  const dateLabel = `${formatDay(now, language, 'weekday')} ${formatDay(now, language, 'dayMonth')}`;
  const languageA11y = t('home.hero.language', { language: t(`common.language.${language}`) });
  const hero = (
    <HomeHero
      insetTop={false}
      date={dateLabel}
      greeting={t('home.greeting', { name: firstName })}
      subtitle={className}
      identity={{
        initials: initialsOf(fullName),
        name: fullName,
        line2: [className, school].filter(Boolean).join(' · ') || undefined,
        actionLabel: knownKeys.has('settings') ? t('home.profile') : undefined,
        // #33 sits in the settings stack (C21); back leads to Settings.
        onAction: () => navigation.navigate('settings', { screen: PROFILE_ROUTE, initial: false }),
        testID: 'home.hero.identity',
      }}
      kpis={
        data
          ? [
              {
                value: data.termAverage == null ? '—' : formatAverage(data.termAverage, language),
                unit: data.termAverage == null ? undefined : '/20',
                label: t('home.kpi.average'),
                onPress: knownKeys.has('grades') ? () => open('grades') : undefined,
              },
              {
                value: data.homeworkDue,
                label: t('home.kpi.homework'),
                onPress: knownKeys.has('homework') ? () => open('homework') : undefined,
              },
            ]
          : []
      }
      loading={home.isPending && !noTerm && homeAvailable}
      loadingKpiCount={2}
      onLanguage={() => setLanguageOpen(true)}
      languageLabel={language.toUpperCase()}
      languageName={t(`common.language.${language}`)}
      onBell={() => open('notifications')}
      badge={badges.data?.notifications}
    />
  );

  const refresh = () => Promise.all([...(homeAvailable ? [home.refetch()] : []), timetable.refetch(), badges.refetch(), cms.refetch()]);

  return (
    <>
      <Screen
        testID="home"
        header={false}
        hero={hero}
        collapsedHeader={{
          title: firstName,
          subtitle: dateLabel,
          actions: [
            {
              icon: 'globe',
              label: language.toUpperCase(),
              onPress: () => setLanguageOpen(true),
              accessibilityLabel: languageA11y,
              testID: 'home.mini.language',
            },
            {
              icon: 'bell',
              badge: badges.data?.notifications,
              onPress: () => open('notifications'),
              accessibilityLabel: t('home.hero.notifications'),
              testID: 'home.mini.bell',
            },
          ],
        }}
        query={noTerm || !homeAvailable ? undefined : home}
        onRefresh={refresh}
        skeleton={{ variant: 'card', count: 3 }}
      >
        {!homeAvailable ? (
          <HomeUnavailable quick={quick} cms={cms} onOpen={open} />
        ) : noTerm ? (
          <EmptyState icon="calendar" title={t('home.noTerm.title')} message={t('home.noTerm.body')} testID="home.noTerm" />
        ) : (
          (d: StudentHome) => (
            <HomeBody
              data={d}
              split={splitTodayAt(timetable.data, today, now)}
              timetable={{
                ready: timetable.isSuccess,
                loading: timetable.isPending,
                error: timetable.isError && !timetable.data ? timetable.error : undefined,
                retry: () => {
                  timetable.refetch();
                },
                retrying: timetable.isFetching,
              }}
              today={today}
              quick={
                cms.isError && !cms.data ? (
                  <ErrorState
                    compact
                    error={cms.error}
                    onRetry={() => {
                      cms.refetch();
                    }}
                    retrying={cms.isFetching}
                    testID="home.quick.error"
                  />
                ) : (
                <QuickAccessGrid
                  items={quick.items}
                  columns={quick.columns}
                  rowsPerPage={quick.rowsPerPage}
                  alignment={quick.alignment}
                  onPress={open}
                  loading={cms.isPending}
                  testID="home.quick"
                />
                )
              }
              onOpen={open}
              canOpen={key => knownKeys.has(key)}
            />
          )
        )}
      </Screen>
      <LanguageSheet visible={languageOpen} onClose={() => setLanguageOpen(false)} testID="home.languageSheet" />
    </>
  );
}

interface HomeBodyProps {
  data: StudentHome;
  split: TodaySplit;
  timetable: { ready: boolean; loading: boolean; error?: unknown; retry: () => void; retrying: boolean };
  today: string;
  quick: React.ReactNode;
  onOpen: (key: string) => void;
  canOpen: (key: string) => boolean;
}

function HomeBody({ data, split, timetable, today, quick, onOpen, canOpen }: HomeBodyProps) {
  const timetableReady = timetable.ready;
  const theme = useTheme();
  const { t } = useTranslation();
  const { language } = useLanguage();
  const toModel = useHomeCardModel();
  const models = data.cards.map(toModel).filter((m): m is NonNullable<typeof m> => m != null && canOpen(m.target));
  const current = split.now ?? split.next;

  const examDays = data.nextExam ? daysBetween(today, data.nextExam.date) : 0;
  const nextExam = data.nextExam ? (
    <HeroCard
      key="nextExam"
      testID="home.nextExam"
      eyebrow={t('home.cards.nextExam')}
      title={data.nextExam.subject}
      caption={`${formatDay(data.nextExam.date, language, 'medium')} · ${formatTime(data.nextExam.start)}`}
      value={examDays <= 0 ? undefined : examDays}
      valueCaption={examDays <= 0 ? t('exams.todayAway') : t('home.cards.daysToGo', { count: examDays })}
      action={canOpen('examTimetable') ? { label: t('home.cards.examTimetable'), onPress: () => onOpen('examTimetable') } : undefined}
    />
  ) : null;

  const cards: React.ReactNode[] = [];
  models.forEach(m => {
    cards.push(<HomeInfoCard key={m.key} model={m} onOpen={onOpen} />);
    if (m.key === 'attendance' && nextExam) {
      cards.push(nextExam);
    }
  });
  if (nextExam && !models.some(m => m.key === 'attendance')) {
    cards.push(nextExam);
  }

  return (
    <View style={{ gap: theme.space[4] }}>
      <SectionHeader title={t('home.quickAccess.title')} testID="home.quickTitle" />
      {quick}

      {timetable.loading ? <Skeleton variant="list" count={2} testID="home.today.loading" /> : null}
      {timetable.error ? (
        <ErrorState compact error={timetable.error} onRetry={timetable.retry} retrying={timetable.retrying} testID="home.today.error" />
      ) : null}

      {timetableReady && current ? (
        <View>
          <TimelineRow
            testID="home.now"
            highlight={split.now ? 'now' : 'next'}
            start={current.start}
            end={current.end}
            period={current.period}
            subject={current.subject}
            code={current.code}
            room={current.room ?? undefined}
            person={current.teacher ?? undefined}
            onPress={canOpen('timetable') ? () => onOpen('timetable') : undefined}
          />
        </View>
      ) : null}

      {cards}

      {timetableReady ? (
        <View style={{ gap: theme.space[2] }}>
          <SectionHeader
            title={t('home.today.rest')}
            action={
              canOpen('timetable')
                ? { label: t('home.today.timetable'), onPress: () => onOpen('timetable'), testID: 'home.rest.timetable' }
                : undefined
            }
            testID="home.rest"
          />
          {split.rest.length > 0 ? (
            split.rest.map(l => (
              <TimelineRow
                key={`${l.period}-${l.start}`}
                testID={`home.rest.P${l.period}`}
                start={l.start}
                end={l.end}
                period={l.period}
                subject={l.subject}
                code={l.code}
                room={l.room ?? undefined}
                person={l.teacher ?? undefined}
              />
            ))
          ) : (
            <Text variant="bodySmall" color="textMuted" testID="home.rest.none">
              {split.hasLessons ? t('home.today.noMore') : t('home.today.dayOff')}
            </Text>
          )}
        </View>
      ) : null}
    </View>
  );
}
