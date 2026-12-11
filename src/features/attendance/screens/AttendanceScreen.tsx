// #25 Attendance (spec-screens #25, prototype S `attendance` @1946). Student: "This term · recent record",
// an accent HeroCard with the rate ("97%") and "32 of 33 days" + "1 late · 0 absent · 1 excused", the four
// count chips (C65), then "Recent days": one row per day with its status badge (and the office note).
// All figures come from the API (the rate is the server's). Parents get the same screen plus their pending
// alerts and the excuse flow in C25. termId: the active term.
import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { AttendanceSummary } from '../../../api/types/attendance';
import { useAuth } from '../../../auth/AuthProvider';
import { HeroCard } from '../../../components/data-display/HeroCard';
import { ListGroup } from '../../../components/data-display/ListGroup';
import { SectionHeader } from '../../../components/data-display/SectionHeader';
import { AttendanceCounts } from '../../../components/domain/AttendanceCounts';
import { Screen } from '../../../components/layout/Screen';
import { statusTone } from '../../../components/primitives/StatusBadge';
import { useLanguage } from '../../../i18n/I18nProvider';
import { useTheme } from '../../../theme';
import { formatDay } from '../../../utils/dates';
import { formatNumber } from '../../../utils/format';
import { useAttendance } from '../api';

export function AttendanceScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { user } = useAuth();
  const attendance = useAttendance(user?.studentId);

  return (
    <Screen
      testID="attendance"
      header={{ title: t('attendance.title'), subtitle: t('attendance.subtitle') }}
      query={attendance}
      isEmpty={(a: AttendanceSummary) => a.schoolDays === 0 && a.days.length === 0}
      empty={{ icon: 'user-check', title: t('attendance.emptyTitle'), message: t('attendance.emptyBody') }}
      skeleton={{ variant: 'card', count: 2 }}
    >
      {(a: AttendanceSummary) => (
        <View style={{ gap: theme.space[4] }}>
          <HeroCard
            testID="attendance.hero"
            eyebrow={t('attendance.rate')}
            value={`${formatNumber(a.rate, language)}%`}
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
          {a.days.length > 0 ? (
            <View style={{ gap: theme.space[2] }}>
              <SectionHeader title={t('attendance.recentDays')} testID="attendance.recentTitle" />
              <ListGroup
                testID="attendance.days"
                rows={a.days.map(d => ({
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
  );
}
