// #16 Report cards (spec-screens #16, prototype S `reportcards` @1847). The current term stays locked until its
// release date (LockedCountdownCard: days left, progress, "Notify me" = a local reminder, spec #49; no preview
// in v1), then the released cards (ReportCardRow: term · year, rank only when sent, conduct, average, mention)
// that open #17, and the coordinator note. Parents get the active child's, with "Signature needed" / "Acknowledged" (signing is on #17).
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useNavigation, type NavigationProp, type ParamListBase } from '@react-navigation/native';
import type { ReportCardList, ReportCardSummary } from '../../../api/types/reportCards';
import { SectionHeader } from '../../../components/data-display/SectionHeader';
import { LockedCountdownCard } from '../../../components/domain/LockedCountdownCard';
import { ReportCardRow } from '../../../components/domain/ReportCardRow';
import { Screen } from '../../../components/layout/Screen';
import { useToast } from '../../../components/overlays/Toast';
import { Card } from '../../../components/primitives/Card';
import { Text } from '../../../components/primitives/Text';
import { useNow } from '../../../hooks/useNow';
import { useCopyContext } from '../../../hooks/useRole';
import { useStudentScope } from '../../../hooks/useStudentScope';
import { isoLTR } from '../../../i18n/isoLTR';
import { useLanguage } from '../../../i18n/I18nProvider';
import { hasReleaseReminder, scheduleReleaseReminder } from '../../../services/localReminders';
import { useTheme } from '../../../theme';
import { beirutDay, daysBetween, formatDay } from '../../../utils/dates';
import { haptics } from '../../../utils/haptics';
import { useReportCards } from '../api';

/** Route of #17 in the reportCards stack (StudentDrawer). */
export const REPORT_CARD_ROUTE = 'reportCards.detail';
export interface ReportCardRouteParams {
  reportCardId: string;
}

export function ReportCardsScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const { language } = useLanguage();
  const toast = useToast();
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const today = beirutDay(useNow());
  const scope = useStudentScope();
  const { studentId } = scope;
  const copy = useCopyContext();
  const list = useReportCards(studentId);
  const [, setTick] = useState(0);
  const ltr = (v: string) => (language === 'ar' ? isoLTR(v) : v);

  return (
    <Screen
      testID="reportCards"
      header={{ title: t('reportCards.title'), subtitle: [scope.fullName, t('reportCards.subtitle')].filter(Boolean).join(' · ') }}
      query={list}
      isEmpty={(d: ReportCardList) => !d.current?.locked && d.items.length === 0}
      empty={{ icon: 'file-text', title: t('reportCards.empty.title'), message: t('reportCards.empty.message', copy) }}
      skeleton={{ variant: 'card', count: 3 }}
    >
      {(d: ReportCardList) => {
        const cur = d.current;
        const reminderId = cur ? `reportCard:${studentId}:${cur.termId}` : '';
        return (
          <View style={{ gap: theme.space[4] }}>
            {cur && cur.locked ? (
              <LockedCountdownCard
                testID="reportCards.locked"
                title={t('reportCards.currentTitle', { term: cur.term })}
                releaseDate={cur.releaseOn}
                daysLeft={cur.releaseOn ? daysBetween(today, cur.releaseOn) : undefined}
                notifySet={hasReleaseReminder(reminderId)}
                onNotify={() => {
                  if (!cur.releaseOn) {
                    return;
                  }
                  const date = formatDay(cur.releaseOn, language, 'medium');
                  scheduleReleaseReminder({ id: reminderId, title: t('reportCards.currentTitle', { term: cur.term }), date: cur.releaseOn, studentId })
                    .then(result => {
                      if (result !== 'set') {
                        toast.show({ tone: 'info', message: t(`push.reminder.${result}`) });
                        return;
                      }
                      haptics.light();
                      setTick(n => n + 1);
                      toast.show({ tone: 'success', message: t('reportCards.notifyToast', { date }) });
                    })
                    .catch(() => toast.show({ tone: 'error', message: t('errors.UNKNOWN') }));
                }}
              />
            ) : null}
            {groupsOf(d.items).map(group => (
              <View key={group.key} style={{ gap: theme.space[2] }}>
                <SectionHeader title={`${ltr(group.year)} · ${ltr(group.className)}`} testID={`reportCards.group.${group.key}`} />
                <Card style={[styles.flush, { paddingVertical: theme.space[1] }]} testID="reportCards.list">
                  {group.items.map((rc, i) => (
                    <View key={rc.reportCardId}>
                      {i > 0 ? (
                        <View style={{ height: theme.layout.hairline, backgroundColor: theme.colors.border, marginStart: theme.space[4] }} />
                      ) : null}
                      <ReportCardRow
                        testID={`reportCards.item.${rc.reportCardId}`}
                        term={rc.term}
                        year={rc.year}
                        average={rc.average}
                        mention={rc.mention}
                        conduct={rc.conduct}
                        rank={rc.rank ?? undefined}
                        classSize={rc.classSize ?? undefined}
                        acknowledged={rc.acknowledged ?? undefined}
                        onPress={() => navigation.navigate(REPORT_CARD_ROUTE, { reportCardId: rc.reportCardId } satisfies ReportCardRouteParams)}
                      />
                    </View>
                  ))}
                </Card>
              </View>
            ))}
            <Text variant="caption" color="textMuted" align="center" testID="reportCards.footer">
              {t('reportCards.footer', copy)}
            </Text>
          </View>
        );
      }}
    </Screen>
  );
}

/** Released cards grouped by school year and class (prototype "2025–2026 · EB8 B"), in the API's order. */
function groupsOf(items: ReportCardSummary[]): { key: string; year: string; className: string; items: ReportCardSummary[] }[] {
  const groups: { key: string; year: string; className: string; items: ReportCardSummary[] }[] = [];
  for (const rc of items) {
    const key = `${rc.year}|${rc.class}`;
    const group = groups.find(g => g.key === key);
    if (group) {
      group.items.push(rc);
    } else {
      groups.push({ key, year: rc.year, className: rc.class, items: [rc] });
    }
  }
  return groups;
}

const styles = StyleSheet.create({
  flush: { paddingHorizontal: 0 },
});
