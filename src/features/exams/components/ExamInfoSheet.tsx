// #19 exam sheet (prototype `examInfo` @2096): the subject, then Date · Time (with the duration) ·
// Countdown · Room · Seat, the syllabus, and for an upcoming exam "Add to calendar" + "Remind me" (both
// local). A completed test shows its date, result and x/20 mark (no mention: the API sends none).
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { CompletedExam, ExamItem } from '../../../api/types/exams';
import { KeyValueCard, type KeyValueRow } from '../../../components/data-display/KeyValueCard';
import { toneFor20 } from '../../../components/domain/ExamRow';
import { BottomSheet } from '../../../components/overlays/BottomSheet';
import { Button } from '../../../components/primitives/Button';
import { Card } from '../../../components/primitives/Card';
import { Text } from '../../../components/primitives/Text';
import { useLargeText } from '../../../hooks/useLargeText';
import { isoLTR } from '../../../i18n/isoLTR';
import { useLanguage } from '../../../i18n/I18nProvider';
import { useTheme } from '../../../theme';
import { formatDay, formatTimeRange } from '../../../utils/dates';
import { formatMark } from '../../../utils/format';
import { minutesBetween } from '../countdown';

export type ExamSheetTarget = { kind: 'upcoming'; item: ExamItem; countdown: number } | { kind: 'done'; exam: CompletedExam };

export interface ExamInfoSheetProps {
  target: ExamSheetTarget | null;
  onClose: () => void;
  onAddToCalendar: (item: ExamItem) => void;
  onRemind: (item: ExamItem) => void;
}

export function ExamInfoSheet({ target, onClose, onAddToCalendar, onRemind }: ExamInfoSheetProps) {
  const theme = useTheme();
  const large = useLargeText();
  const { t } = useTranslation();
  const { language } = useLanguage();
  const ltr = (s: string) => (language === 'ar' ? isoLTR(s) : s);

  let title = '';
  let rows: KeyValueRow[] = [];
  let body: React.ReactNode = null;
  let footer: React.ReactNode;

  if (target?.kind === 'upcoming') {
    const { item, countdown } = target;
    title = item.subject;
    rows = [
      { key: 'date', label: t('exams.date'), value: formatDay(item.date, language, 'long') },
      {
        key: 'time',
        label: t('exams.time'),
        value: `${formatTimeRange(item.start, item.end, language)} · ${t('exams.minutes', { count: minutesBetween(item.start, item.end) })}`,
        tabular: true,
      },
      {
        key: 'countdown',
        label: t('exams.countdown'),
        value: countdown <= 0 ? t('exams.examToday') : countdown === 1 ? t('exams.inOneDay') : t('exams.inDaysLong', { count: countdown }),
      },
      { key: 'room', label: t('exams.room'), value: ltr(item.room) },
      { key: 'seat', label: t('exams.seat'), value: ltr(item.seat), tabular: true },
    ];
    body = item.syllabus ? (
      <View style={{ gap: theme.space[2] }}>
        <Text variant="overline" color="textMuted">
          {t('exams.syllabus')}
        </Text>
        <Card testID="examSheet.syllabus">
          <Text variant="bodySmall">{item.syllabus}</Text>
        </Card>
      </View>
    ) : null;
    footer = (
      <View style={[large ? null : styles.row, { gap: theme.space[3] }]}>
        <View style={large ? null : styles.grow}>
          <Button label={t('exams.addToCalendar')} icon="calendar-plus" fullWidth onPress={() => onAddToCalendar(item)} testID="examSheet.addToCalendar" />
        </View>
        <View style={large ? null : styles.grow}>
          <Button label={t('exams.remindMe')} icon="bell-ring" variant="secondary" fullWidth onPress={() => onRemind(item)} testID="examSheet.remind" />
        </View>
      </View>
    );
  } else if (target?.kind === 'done') {
    const { exam } = target;
    title = exam.name;
    rows = [
      { key: 'date', label: t('exams.date'), value: formatDay(exam.date, language, 'long') },
      { key: 'result', label: t('exams.result'), value: ltr(exam.result), tabular: true },
      // No mention: the response has none, and screens never derive one (ADR-010).
      { key: 'mark', label: t('exams.mark'), badge: { label: formatMark(exam.outOf20, language), tone: toneFor20(exam.outOf20) } },
    ];
  }

  return (
    <BottomSheet visible={!!target} onClose={onClose} title={title} footer={footer} testID="examSheet">
      <View style={{ gap: theme.space[4] }}>
        <KeyValueCard rows={rows} testID="examSheet.details" />
        {body}
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  grow: { flex: 1 },
});
