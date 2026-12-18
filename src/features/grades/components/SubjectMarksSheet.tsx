// #15 Subject marks (spec-screens #15, prototype `subjectBreakdown` @932). A bottom sheet: the subject chip,
// name, "N graded assessments", the average /20 with the API's mention badge, then one row per PUBLISHED
// assessment (name, "Quiz · 15% of average · Thu 5 Nov", "18/20" and its mark out of 20 in tone), the
// explanatory note and Close. Drafts and unmarked work never arrive (server rule). Loading after 300 ms,
// error with Retry inside the sheet (HomeworkSheet pattern).
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { SubjectGrades } from '../../../api/types/grades';
import { toneFor20 } from '../../../components/domain/ExamRow';
import { ErrorState } from '../../../components/feedback/ErrorState';
import { Skeleton } from '../../../components/feedback/Skeleton';
import { BottomSheet } from '../../../components/overlays/BottomSheet';
import { Button } from '../../../components/primitives/Button';
import { Card } from '../../../components/primitives/Card';
import { StatusBadge, toneColors } from '../../../components/primitives/StatusBadge';
import { SubjectAvatar } from '../../../components/primitives/SubjectAvatar';
import { Text } from '../../../components/primitives/Text';
import { useDelayedFlag } from '../../../hooks/useDelayedFlag';
import { useLargeText } from '../../../hooks/useLargeText';
import { isoLTR } from '../../../i18n/isoLTR';
import { useLanguage } from '../../../i18n/I18nProvider';
import { useTheme } from '../../../theme';
import { formatDay } from '../../../utils/dates';
import { formatAverage, formatMark, formatNumber, mentionKey } from '../../../utils/format';
import { subjectCodeFor } from '../../../utils/subjectCodes';
import { useSubjectGrades } from '../api';

export interface SubjectSheetTarget {
  subjectId: string;
  /** From the list row, shown while the sheet loads. */
  name: string;
  code?: string;
}

export interface SubjectMarksSheetProps {
  target: SubjectSheetTarget | null;
  studentId: string | undefined;
  onClose: () => void;
}

export function SubjectMarksSheet({ target, studentId, onClose }: SubjectMarksSheetProps) {
  const { t } = useTranslation();
  const q = useSubjectGrades(studentId, target?.subjectId);
  const data = target && q.data ? q.data : undefined;
  const showSkeleton = useDelayedFlag(!!target && !data && !q.isError);
  return (
    <BottomSheet
      visible={!!target}
      onClose={onClose}
      title={data?.subject ?? target?.name ?? t('grades.title')}
      testID="subjectSheet"
      footer={<Button label={t('common.close')} variant="secondary" onPress={onClose} testID="subjectSheet.closeButton" />}
    >
      {!target ? null : data ? (
        <SheetBody key={target.subjectId} data={data} code={target.code} />
      ) : q.isError ? (
        <ErrorState error={q.error} compact onRetry={() => q.refetch()} testID="subjectSheet.error" />
      ) : showSkeleton ? (
        <Skeleton variant="card" count={2} testID="subjectSheet.skeleton" />
      ) : null}
    </BottomSheet>
  );
}

function SheetBody({ data, code }: { data: SubjectGrades; code?: string }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { language } = useLanguage();
  const large = useLargeText();
  const ltr = (s: string) => (language === 'ar' ? isoLTR(s) : s);
  const avg = data.average == null ? undefined : formatAverage(data.average, language);

  return (
    <View style={{ gap: theme.space[4] }}>
      {/* Large text: the marks go under the words, here and in each row. */}
      <View style={[large ? null : styles.head, { gap: theme.space[3] }]}>
        <View style={[styles.head, large ? null : styles.flex, { gap: theme.space[3] }]}>
        <SubjectAvatar code={subjectCodeFor(data.subject, code)} size={48} />
        <View style={styles.flex}>
          <Text variant="bodySmall" color="textMuted">
            {data.teacher}
          </Text>
          <Text variant="bodySmall" color="textMuted" testID="subjectSheet.count">
            {t('grades.sheet.gradedCount', { count: data.assessments.length })}
          </Text>
        </View>
        </View>
        {avg ? (
          <View
            style={[large ? styles.under : styles.end, { gap: large ? theme.space[2] : theme.space[1] }]}
            accessible
            accessibilityLabel={[t('grades.outOf20Value', { value: avg }), data.mention ? t(mentionKey(data.mention)) : undefined]
              .filter(Boolean)
              .join(', ')}
          >
            <Text variant="title1" weight={800} testID="subjectSheet.average">
              {avg}
              <Text variant="caption" color="textMuted" weight={600}>
                {t('grades.outOf20Short')}
              </Text>
            </Text>
            {data.mention && data.average != null ? (
              <StatusBadge label={t(mentionKey(data.mention))} tone={toneFor20(data.average)} size="S" testID="subjectSheet.mention" />
            ) : null}
          </View>
        ) : null}
      </View>

      {data.assessments.length === 0 ? (
        <Card testID="subjectSheet.empty">
          <Text variant="bodySmall" color="textMuted" align="center">
            {t('grades.sheet.empty')}
          </Text>
        </Card>
      ) : (
        <Card style={[styles.flush, { paddingVertical: theme.space[1] }]} testID="subjectSheet.list">
          {data.assessments.map((a, i) => {
            const meta = t('grades.sheet.assessmentMeta', {
              type: t(`grades.type.${a.type}`),
              weight: formatNumber(a.weightPct, language),
              date: formatDay(a.date, language, 'medium'),
            });
            const absent = !!a.isAbsent;
            const raw = absent ? t('grades.sheet.absent') : formatMark(a.score, language, a.max);
            const out20 = ltr(`${formatAverage(a.outOf20, language)}/20`);
            return (
              <View
                key={a.assessmentId}
                testID={`subjectSheet.item.${a.assessmentId}`}
                accessible
                accessibilityLabel={[a.name, meta, raw, absent ? undefined : t('grades.outOf20Value', { value: formatAverage(a.outOf20, language) })].filter(Boolean).join(', ')}
                style={[
                  large ? null : styles.row,
                  { gap: large ? theme.space[1] : theme.space[3], paddingVertical: theme.space[3], paddingHorizontal: theme.space[4] },
                  i > 0 ? { borderTopWidth: theme.layout.hairline, borderTopColor: theme.colors.border } : null,
                ]}
              >
                <View style={[large ? null : styles.flex, { gap: theme.space[1] }]}>
                  <Text variant="body" weight={600}>
                    {a.name}
                  </Text>
                  <Text variant="caption" color="textMuted">
                    {meta}
                  </Text>
                </View>
                <View style={large ? [styles.under, { gap: theme.space[2] }] : styles.end}>
                  <Text variant="body" weight={800} tabular>
                    {raw}
                  </Text>
                  {absent ? null : (
                    <Text variant="caption" weight={700} tabular color={toneColors[toneFor20(a.outOf20)].fg}>
                    {out20}
                  </Text>
                  )}
                </View>
              </View>
            );
          })}
        </Card>
      )}
      <Text variant="caption" color="textMuted" testID="subjectSheet.note">
        {t('grades.sheet.note')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flush: { paddingHorizontal: 0 },
  head: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
  end: { alignItems: 'flex-end' },
  under: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' },
  row: { flexDirection: 'row', alignItems: 'center' },
});
