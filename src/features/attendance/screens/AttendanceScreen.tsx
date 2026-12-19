// #25 Attendance (spec-screens #25, prototype S `attendance` @1946). Student: "This term · recent record",
// an accent HeroCard with the rate ("97%") and "32 of 33 days" + "1 late · 0 absent · 1 excused", the four
// count chips (C65), then "Recent days": one row per day with its status badge (and the office note).
// All figures come from the API (the rate is the server's). Parents also see the late arrivals and
// absences still to explain (`pendingAlerts`, C24) and give or change a reason (#26, C25). termId: the active term.
import React, { useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { AttendanceAlert, AttendanceDay, AttendanceStatus, AttendanceSummary } from '../../../api/types/attendance';
import { HeroCard } from '../../../components/data-display/HeroCard';
import { ListGroup } from '../../../components/data-display/ListGroup';
import { SectionHeader } from '../../../components/data-display/SectionHeader';
import { AttendanceCounts } from '../../../components/domain/AttendanceCounts';
import { Callout } from '../../../components/feedback/Callout';
import { Screen } from '../../../components/layout/Screen';
import { Button } from '../../../components/primitives/Button';
import { statusTone } from '../../../components/primitives/StatusBadge';
import { useCopyContext } from '../../../hooks/useRole';
import { useStudentScope, withChildName } from '../../../hooks/useStudentScope';
import { useLanguage } from '../../../i18n/I18nProvider';
import { useTheme } from '../../../theme';
import { formatDay } from '../../../utils/dates';
import { formatNumber } from '../../../utils/format';
import { useAttendance } from '../api';
import { ExcuseSheet } from '../components/ExcuseSheet';

/** A late arrival or absence the school office wants explained: what, when, and where the excuse stands. */
/** Days with a roll call only: the server also lists days nobody marked (`notRecorded`). */
export function recordedDays(days: AttendanceDay[]): (AttendanceDay & { status: AttendanceStatus })[] {
  return days.filter((d): d is AttendanceDay & { status: AttendanceStatus } => d.status !== 'notRecorded');
}

function AlertCard({ alert: a, onExplain }: { alert: AttendanceAlert; onExplain: () => void }) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  // The office's answer is final (409 EXCUSE_ALREADY_REVIEWED).
  const open = a.excuseStatus === 'pending' || a.excuseStatus === 'submitted';
  const title = t(`attendance.alert.title.${a.status === 'late' ? 'late' : 'absent'}`, { date: formatDay(a.date, language, 'medium') });
  const explain = t(`attendance.reason.${a.excuseStatus === 'pending' ? 'give' : 'change'}`);
  return (
    <Callout
      tone={a.excuseStatus === 'approved' ? 'success' : a.excuseStatus === 'submitted' ? 'info' : 'warning'}
      title={title}
      text={[
        t('agenda.periodLabel', { n: a.period }),
        a.subject,
        a.minutesLate ? t('attendance.alert.minutesLate', { count: a.minutesLate }) : undefined,
        t(`attendance.alert.excuse.${a.excuseStatus}`),
      ]
        .filter(Boolean)
        .join(' · ')}
      action={
        open ? (
          <Button
            variant={a.excuseStatus === 'pending' ? 'primary' : 'secondary'}
            fullWidth={false}
            label={explain}
            accessibilityLabel={`${explain}, ${title}`}
            onPress={onExplain}
            testID={`attendance.alert.${a.attendanceRecordId}.explain`}
          />
        ) : undefined
      }
      testID={`attendance.alert.${a.attendanceRecordId}`}
    />
  );
}

export function AttendanceScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const { language } = useLanguage();
  const scope = useStudentScope();
  const { studentId } = scope;
  const copy = useCopyContext();
  const attendance = useAttendance(studentId);
  const [explaining, setExplaining] = useState<AttendanceAlert | null>(null);

  return (
    <>
      <Screen
        testID="attendance"
        header={{ title: t('attendance.title'), subtitle: withChildName(scope, t('attendance.subtitle')) }}
        query={attendance}
        isEmpty={(a: AttendanceSummary) => a.schoolDays === 0 && a.days.length === 0}
        empty={{ icon: 'user-check', title: t('attendance.emptyTitle'), message: t('attendance.emptyBody', copy) }}
        skeleton={{ variant: 'card', count: 2 }}
      >
        {(a: AttendanceSummary) => (
          <View style={{ gap: theme.space[4] }}>
            {(a.pendingAlerts ?? []).map(alert => (
              <AlertCard key={alert.attendanceRecordId} alert={alert} onExplain={() => setExplaining(alert)} />
            ))}
            <HeroCard
              testID="attendance.hero"
              eyebrow={t('attendance.rate')}
              value={a.rate == null ? '–' : `${formatNumber(a.rate, language)}%`}
              title={t('attendance.daysOf', {
                attended: formatNumber(a.daysAttended, language),
                total: formatNumber(a.schoolDays, language),
              })}
              caption={t('attendance.counts', {
                late: formatNumber(a.late, language),
                absent: formatNumber(a.absent, language),
                excused: formatNumber(a.excused, language),
              })}
            />
            <AttendanceCounts
              testID="attendance.counts"
              counts={{ present: Math.max(0, a.daysAttended - a.late), late: a.late, absent: a.absent, excused: a.excused }}
            />
            {recordedDays(a.days).length > 0 ? (
              <View style={{ gap: theme.space[2] }}>
                <SectionHeader title={t('attendance.recentDays')} testID="attendance.recentTitle" />
                <ListGroup
                  testID="attendance.days"
                  rows={recordedDays(a.days).map(d => ({
                    key: d.date,
                    testID: `attendance.day.${d.date}`,
                    title: formatDay(d.date, language, 'medium'),
                    subtitle: d.note ?? undefined,
                    badge: { label: t(`common.attendance.${d.status}`), tone: statusTone(d.status) },
                  }))}
                />
              </View>
            ) : null}
          </View>
        )}
      </Screen>
      {scope.childLine ? <ExcuseSheet alert={explaining} onClose={() => setExplaining(null)} /> : null}
    </>
  );
}
