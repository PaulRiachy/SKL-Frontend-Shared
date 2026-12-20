// #04 Home, teacher variant (spec-screens #04 / #16, prototype T `home` @1647, gallery shot-t-home; C29).
// Hero: date · term, "Hello, Ms. Dana Khoury", language, bell, the identity card (subject · homeroom, opens
// Settings: the teacher's profile card lives there, spec #33) and four KPI tiles. Then quick access (CMS +
// /badges), "Today's classes" (tap → #49 Class detail) and "Needs attention". Numbers come from the API as they are.
import React, { useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useNavigation, type NavigationProp, type ParamListBase } from '@react-navigation/native';
import { isAppError } from '../../../api/errors';
import type { TeacherHome } from '../../../api/types/home';
import type { TeacherClassRow } from '../../../api/types/teacherClasses';
import { useAuth } from '../../../auth/AuthProvider';
import { ListGroup } from '../../../components/data-display/ListGroup';
import { SectionHeader } from '../../../components/data-display/SectionHeader';
import { EmptyState } from '../../../components/feedback/EmptyState';
import { ErrorState } from '../../../components/feedback/ErrorState';
import { Screen } from '../../../components/layout/Screen';
import { HomeHero } from '../../../components/navigation/HomeHero';
import { initialsOf } from '../../../components/navigation/InitialsAvatar';
import { QuickAccessGrid } from '../../../components/navigation/QuickAccessGrid';
import { LanguageSheet } from '../../../components/overlays/LanguageSheet';
import { SubjectAvatar } from '../../../components/primitives/SubjectAvatar';
import { Text } from '../../../components/primitives/Text';
import { useNow } from '../../../hooks/useNow';
import { useRole } from '../../../hooks/useRole';
import { useLanguage } from '../../../i18n/I18nProvider';
import { isoLTR, isoParts } from '../../../i18n/isoLTR';
import { useDrawerKeys } from '../../../navigation/drawerKeys';
import { openDrawerKey } from '../../../navigation/openDrawerKey';
import { buildQuickAccessModel } from '../../../navigation/quickAccessModel';
import { useTheme } from '../../../theme';
import { formatDay, formatTime } from '../../../utils/dates';
import { formatNumber } from '../../../utils/format';
import { useBadges, useCmsConfig } from '../../config/api';
import { useTeacherClasses } from '../../teacherClasses/api';
import { CLASS_DETAIL_ROUTE } from '../../teacherClasses/routes';
import { useTeacherHome } from '../api';
import { HomeUnavailable } from '../components/HomeUnavailable';
import { useFeatureAvailable } from '../../../api/availability';
import { endpoints } from '../../../api/endpoints';
import { NeedsAttentionList } from '../components/NeedsAttentionList';

export function TeacherHomeScreen() {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const role = useRole();
  const { user } = useAuth();
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const knownKeys = useDrawerKeys();
  const now = useNow();

  const homeAvailable = useFeatureAvailable(endpoints.home.teacher);
  const home = useTeacherHome();
  // The full list (cached for My classes) gives the subject codes and the homeroom class: #16 has neither.
  const classes = useTeacherClasses('all');
  const cms = useCmsConfig(role, language);
  const badges = useBadges();
  const [languageOpen, setLanguageOpen] = useState(false);

  const canOpen = (key: string) => knownKeys.has(key);
  const open = (key: string) => {
    if (canOpen(key)) {
      navigation.navigate(key);
    }
  };
  const openClass = (classId: string) => {
    if (canOpen('classes')) {
      navigation.navigate('classes', { screen: CLASS_DETAIL_ROUTE, params: { classId }, initial: false });
    }
  };

  const data = home.data;
  const noTerm = isAppError(home.error) && home.error.code === 'NO_ACTIVE_TERM';
  const fullName = data?.teacher.fullName ?? user?.fullName ?? '';
  // "Ms. Dana Khoury" → "Ms. Khoury" (prototype hero @1650); a name without a title stays whole.
  const greetName = shortTitleName(data?.teacher.displayName ?? fullName);
  const rows = classes.data?.classes ?? [];
  const subjects = [...new Set(rows.map(c => c.subjectName))];
  const homeroom = rows.find(c => c.isHomeroom);
  const ltr = (s: string) => (language === 'ar' ? isoLTR(s) : s);
  const line2 = [...subjects, homeroom ? t('home.teacher.homeroom', { group: ltr(homeroom.group) }) : null]
    .filter((s): s is string => !!s)
    .join(' · ');
  const quick = buildQuickAccessModel(cms.data?.quickAccess, knownKeys, badges.data);
  const dateLabel = `${formatDay(now, language, 'weekday')} ${formatDay(now, language, 'dayMonth')}`;
  const languageName = t(`common.language.${language}`);
  const kpis = data?.kpis;

  const hero = (
    <HomeHero
      insetTop={false}
      date={data ? t('home.teacher.termLine', { date: dateLabel, term: data.termLabel }) : dateLabel}
      greeting={t('home.teacher.greeting', { name: greetName })}
      identity={{
        initials: initialsOf(fullName),
        name: fullName,
        line2: (language === 'ar' ? isoParts(line2, true) : line2) || undefined,
        actionLabel: canOpen('settings') ? t('home.profile') : undefined,
        onAction: () => open('settings'),
        testID: 'home.hero.identity',
      }}
      kpis={
        kpis
          ? [
              {
                value: formatNumber(kpis.classesToday, language),
                label: t('home.teacher.kpi.classesToday'),
                onPress: canOpen('classes') ? () => open('classes') : undefined,
                testID: 'home.kpi.classesToday',
              },
              {
                value: formatNumber(kpis.totalStudents, language),
                label: t('home.teacher.kpi.students'),
                onPress: canOpen('classes') ? () => openDrawerKey(navigation, 'classes', { filter: 'all' }) : undefined,
                testID: 'home.kpi.students',
              },
              {
                value: formatNumber(kpis.toGrade, language),
                label: t('home.teacher.kpi.toGrade'),
                onPress: canOpen('homeworkReview') ? () => open('homeworkReview') : undefined,
                testID: 'home.kpi.toGrade',
              },
              {
                value: formatNumber(kpis.newMessages, language),
                label: t('home.teacher.kpi.newMessages'),
                onPress: canOpen('messages') ? () => open('messages') : undefined,
                testID: 'home.kpi.newMessages',
              },
            ]
          : []
      }
      loading={home.isPending && !noTerm && homeAvailable}
      loadingKpiCount={4}
      onLanguage={() => setLanguageOpen(true)}
      languageLabel={language.toUpperCase()}
      languageName={languageName}
      onBell={() => open('notifications')}
      badge={badges.data?.notifications}
    />
  );

  const refresh = () => Promise.all([...(homeAvailable ? [home.refetch()] : []), classes.refetch(), badges.refetch(), cms.refetch()]);

  return (
    <>
      <Screen
        testID="home"
        header={false}
        hero={hero}
        collapsedHeader={{
          title: greetName,
          subtitle: dateLabel,
          actions: [
            {
              icon: 'globe',
              label: language.toUpperCase(),
              onPress: () => setLanguageOpen(true),
              accessibilityLabel: t('home.hero.language', { language: languageName }),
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
        ) : data ? (
          <TeacherHomeBody
            data={data}
            classes={rows}
            canOpen={canOpen}
            onOpen={open}
            onOpenClass={openClass}
            onOpenWithClass={(key, classId) => (classId ? openDrawerKey(navigation, key, { classId }) : open(key))}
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
          />
        ) : null}
      </Screen>
      <LanguageSheet visible={languageOpen} onClose={() => setLanguageOpen(false)} testID="home.languageSheet" />
    </>
  );
}

interface TeacherHomeBodyProps {
  data: TeacherHome;
  classes: TeacherClassRow[];
  quick: React.ReactNode;
  canOpen: (key: string) => boolean;
  onOpen: (key: string) => void;
  onOpenClass: (classId: string) => void;
  onOpenWithClass: (key: string, classId: string | null) => void;
}

function TeacherHomeBody({ data, classes, quick, canOpen, onOpen, onOpenClass, onOpenWithClass }: TeacherHomeBodyProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { language } = useLanguage();
  const ltr = (s: string) => (language === 'ar' ? isoLTR(s) : s);
  const opensClasses = canOpen('classes');

  return (
    <View style={{ gap: theme.space[4] }}>
      <SectionHeader title={t('home.quickAccess.title')} testID="home.quickTitle" />
      {quick}

      <SectionHeader
        title={t('home.teacher.today')}
        testID="home.todayTitle"
        action={
          opensClasses
            ? {
                label: t('common.seeAll'),
                onPress: () => onOpen('classes'),
                accessibilityLabel: t('home.teacher.allClasses'),
                testID: 'home.today.all',
              }
            : undefined
        }
      />
      {data.todaysClasses.length > 0 ? (
        <ListGroup
          testID="home.today"
          rows={data.todaysClasses.map(c => {
            // #16 has no subject code: it comes from #107; until then, no chip (never derived from the name).
            const code = classes.find(r => r.classId === c.classId)?.subjectCode;
            const meta = t('home.teacher.classMeta', { room: ltr(c.room ?? '–'), time: ltr(formatTime(c.time)), period: ltr(c.period) });
            return {
              key: `${c.classId}-${c.period}`,
              testID: `home.today.${c.classId}`,
              leading: code ? <SubjectAvatar code={code} /> : undefined,
              title: t('home.teacher.classLine', { subject: c.subject, group: ltr(c.group) }),
              subtitle: language === 'ar' ? isoParts(meta, true) : meta,
              badge: c.attendanceSubmitted
                ? { label: t('home.teacher.attendanceDone'), tone: 'success' as const }
                : { label: t('home.teacher.students', { count: c.studentsCount }), tone: 'neutral' as const },
              chevron: opensClasses,
              accessibilityHint: opensClasses ? t('teacherClasses.open', { subject: c.subject, group: c.group }) : undefined,
              onPress: opensClasses ? () => onOpenClass(c.classId) : undefined,
            };
          })}
        />
      ) : (
        <Text variant="bodySmall" color="textMuted" testID="home.today.none">
          {t('home.teacher.noClasses')}
        </Text>
      )}

      <SectionHeader title={t('home.teacher.attention')} testID="home.attentionTitle" />
      {data.needsAttention.length > 0 ? (
        <NeedsAttentionList items={data.needsAttention} canOpen={canOpen} onOpen={onOpenWithClass} />
      ) : (
        <Text variant="bodySmall" color="textMuted" testID="home.attention.none">
          {t('home.teacher.attentionNone')}
        </Text>
      )}
    </View>
  );
}

/** Title + family name when the display name starts with a title ("Ms. Dana Khoury" → "Ms. Khoury"). */
export function shortTitleName(name: string): string {
  const m = /^((?:mr|mrs|ms|dr|m|mme|mlle)\.?)\s+(.+)$/i.exec(name.trim());
  if (!m) {
    return name;
  }
  const parts = m[2].split(/\s+/);
  return parts.length > 1 ? `${m[1]} ${parts[parts.length - 1]}` : name;
}
