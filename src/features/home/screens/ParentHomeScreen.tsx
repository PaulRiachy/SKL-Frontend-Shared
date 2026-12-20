// #04 Home, parent variant (spec-screens #04, prototype P `home` @2580, gallery shot-p-home).
// Hero (C02): date, "Hello, Mr. Fadi Haddad", language, bell, and the active child's card with Switch (#39).
// Then, for the active child: two KPI tiles on white (C27), quick access (C05, CMS + this child's /badges),
// "For Omar" (`forChild[]`), "Recent activity" and the fees banner. Numbers come from the API as they are.
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useNavigation, type NavigationProp, type ParamListBase } from '@react-navigation/native';
import { isAppError } from '../../../api/errors';
import type { StudentHomeResponse } from '../../../api/types/home';
import { useAuth } from '../../../auth/AuthProvider';
import { KpiTile } from '../../../components/data-display/KpiTile';
import { SectionHeader } from '../../../components/data-display/SectionHeader';
import { Callout } from '../../../components/feedback/Callout';
import { EmptyState } from '../../../components/feedback/EmptyState';
import { ErrorState } from '../../../components/feedback/ErrorState';
import { Screen, type ScreenQuery } from '../../../components/layout/Screen';
import { HomeHero } from '../../../components/navigation/HomeHero';
import { initialsOf } from '../../../components/navigation/InitialsAvatar';
import { QuickAccessGrid } from '../../../components/navigation/QuickAccessGrid';
import { LanguageSheet } from '../../../components/overlays/LanguageSheet';
import { Icon } from '../../../components/primitives/Icon';
import { Text } from '../../../components/primitives/Text';
import { useActiveChild } from '../../../hooks/useActiveChild';
import { HUGE_TEXT_SCALE, useLargeText } from '../../../hooks/useLargeText';
import { useNow } from '../../../hooks/useNow';
import { useRole } from '../../../hooks/useRole';
import { useLanguage } from '../../../i18n/I18nProvider';
import { isoLTR } from '../../../i18n/isoLTR';
import { CHILDREN_KEY, useDrawerKeys } from '../../../navigation/drawerKeys';
import { buildQuickAccessModel } from '../../../navigation/quickAccessModel';
import { useTheme } from '../../../theme';
import { beirutDay, formatDay } from '../../../utils/dates';
import { formatAverage, formatNumber, formatUSD } from '../../../utils/format';
import { useBadges, useCmsConfig, useProfile } from '../../config/api';
import { useStudentHome } from '../api';
import { HomeUnavailable } from '../components/HomeUnavailable';
import { useFeatureAvailable } from '../../../api/availability';
import { endpoints } from '../../../api/endpoints';
import { ForChildList } from '../components/ForChildList';
import { RecentActivityList } from '../components/RecentActivityList';

export function ParentHomeScreen() {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const role = useRole();
  const { user } = useAuth();
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const knownKeys = useDrawerKeys();
  const now = useNow();
  const { studentId, child, children, query: childrenQuery, openSwitcher } = useActiveChild();

  const homeAvailable = useFeatureAvailable(endpoints.home.student);
  const home = useStudentHome(studentId);
  const cms = useCmsConfig(role, language);
  const badges = useBadges(studentId, { enabled: !!studentId });
  const profile = useProfile();
  const [languageOpen, setLanguageOpen] = useState(false);

  const canOpen = (key: string) => knownKeys.has(key);
  const open = (key: string) => {
    if (key === CHILDREN_KEY) {
      openSwitcher();
    } else if (canOpen(key)) {
      navigation.navigate(key);
    }
  };

  const noChildren = !!childrenQuery?.data && children.length === 0;
  const noTerm = isAppError(home.error) && home.error.code === 'NO_ACTIVE_TERM';
  const childName = child?.fullName ?? home.data?.student.fullName ?? '';
  // Until a child is known (loading, failed, none linked) the card shows the parent, without Switch: never a nameless button.
  const cardName = childName || (user?.fullName ?? '');
  const number = child
    ? t('home.child.number', { number: language === 'ar' ? isoLTR(child.studentNumber) : child.studentNumber })
    : undefined;
  const quick = buildQuickAccessModel(cms.data?.quickAccess, knownKeys, badges.data);
  const dateLabel = `${formatDay(now, language, 'weekday')} ${formatDay(now, language, 'dayMonth')}`;
  const languageName = t(`common.language.${language}`);

  // No child known yet: the list of children is what Home waits for (or failed on).
  const query: ScreenQuery<unknown> | undefined = studentId && homeAvailable ? home : childrenQuery;
  const refresh = () =>
    Promise.all([childrenQuery?.refetch(), cms.refetch(), ...(studentId ? [...(homeAvailable ? [home.refetch()] : []), badges.refetch()] : [])]);

  let body: React.ReactNode = null;
  if (noChildren) {
    body = (
      <EmptyState
        icon="users"
        title={t('home.parent.noChildrenTitle')}
        message={t('home.parent.noChildrenBody')}
        testID="home.noChildren"
      />
    );
  } else if (!homeAvailable) {
    body = <HomeUnavailable quick={quick} cms={cms} onOpen={open} />;
  } else if (noTerm) {
    body = <EmptyState icon="calendar" title={t('home.noTerm.title')} message={t('home.noTerm.body')} testID="home.noTerm" />;
  } else if (home.data) {
    body = (
      <ParentHomeBody
        data={home.data}
        firstName={child?.firstName ?? childName.split(/\s+/)[0] ?? ''}
        now={now}
        canOpen={canOpen}
        onOpen={open}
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
    );
  }

  return (
    <>
      <Screen
        testID="home"
        header={false}
        hero={
          <HomeHero
            insetTop={false}
            date={dateLabel}
            greeting={t('home.parent.greeting', { name: profile.data?.displayName ?? user?.fullName ?? '' })}
            identity={{
              initials: initialsOf(cardName),
              name: cardName,
              line2: [child?.className ?? home.data?.student.class, number].filter(Boolean).join(' · ') || undefined,
              avatarColor: child?.avatarColor ?? undefined,
              actionLabel: childName ? t('home.parent.switch') : undefined,
              actionIcon: 'arrow-left-right',
              onAction: openSwitcher,
              testID: 'home.hero.identity',
            }}
            onLanguage={() => setLanguageOpen(true)}
            languageLabel={language.toUpperCase()}
            languageName={languageName}
            onBell={() => open('notifications')}
            badge={badges.data?.notifications}
          />
        }
        collapsedHeader={{
          title: cardName,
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
        query={noTerm || noChildren ? undefined : query}
        onRefresh={refresh}
        skeleton={{ variant: 'card', count: 3 }}
      >
        {body}
      </Screen>
      <LanguageSheet visible={languageOpen} onClose={() => setLanguageOpen(false)} testID="home.languageSheet" />
    </>
  );
}

interface ParentHomeBodyProps {
  data: StudentHomeResponse;
  firstName: string;
  now: Date;
  quick: React.ReactNode;
  canOpen: (key: string) => boolean;
  onOpen: (key: string) => void;
}

function ParentHomeBody({ data, firstName, now, quick, canOpen, onOpen }: ParentHomeBodyProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { language } = useLanguage();
  const stacked = useLargeText(HUGE_TEXT_SCALE);
  const { kpis, feesSummary } = data;
  const forChild = data.forChild ?? [];
  const recent = data.recentActivity ?? [];
  const average = kpis?.termAverage ?? null;

  return (
    <View style={{ gap: theme.space[4] }}>
      {kpis ? (
        <View style={[stacked ? null : styles.row, { gap: theme.space[3] }]}>
          <KpiTile
            tone="surface"
            value={kpis.attendancePct == null ? '–' : formatNumber(kpis.attendancePct, language)}
            unit="%"
            label={t('home.parent.attendance')}
            onPress={canOpen('attendance') ? () => onOpen('attendance') : undefined}
            testID="home.kpi.attendance"
          />
          <KpiTile
            tone="surface"
            value={average == null ? '—' : formatAverage(average, language)}
            unit={average == null ? undefined : '/20'}
            label={t('home.kpi.average')}
            onPress={canOpen('grades') ? () => onOpen('grades') : undefined}
            testID="home.kpi.average"
          />
        </View>
      ) : null}

      <SectionHeader title={t('home.quickAccess.title')} testID="home.quickTitle" />
      {quick}

      <SectionHeader title={t('home.parent.forChild', { name: firstName })} testID="home.forChildTitle" />
      {forChild.length > 0 ? (
        <ForChildList items={forChild} today={beirutDay(now)} canOpen={canOpen} onOpen={onOpen} />
      ) : (
        <Text variant="bodySmall" color="textMuted" testID="home.forChild.none">
          {t('home.parent.forChildNone')}
        </Text>
      )}

      <SectionHeader title={t('home.parent.recent')} testID="home.recentTitle" />
      {recent.length > 0 ? (
        <RecentActivityList items={recent} now={now} canOpen={canOpen} onOpen={onOpen} />
      ) : (
        <Text variant="bodySmall" color="textMuted" testID="home.recent.none">
          {t('home.parent.recentNone')}
        </Text>
      )}

      {feesSummary && feesSummary.totalDue > 0 ? (
        <Callout
          tone="warning"
          title={t('home.parent.feesDue', { amount: formatUSD(feesSummary.totalDue, language) })}
          text={
            feesSummary.nextDueDate
              ? t('home.parent.feesNext', { date: formatDay(feesSummary.nextDueDate, language, 'dayMonth') })
              : undefined
          }
          trailing={
            canOpen('fees') ? <Icon name="chevron-right" size={theme.layout.iconButtonIcon} color="warningOn" /> : undefined
          }
          onPress={canOpen('fees') ? () => onOpen('fees') : undefined}
          accessibilityHint={t('home.parent.feesOpen')}
          testID="home.fees"
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
});
