// #14 Grades (spec-screens #14, prototype S `grades` @1791). Top to bottom: the ScoreRing hero (general
// average, the API's mention, the rank only when the API sends it, chips "8 subjects" and the change since last
// term), the "Progress" card (BarChart: past terms + this term, latest highlighted), "By subject" ProgressRows
// (tap → #15 Subject marks sheet) and the mention scale note. Marks are shown as the API sends them; tone from
// toneFor20; nothing is derived on the phone (ADR-010/021). Parents get the same screen for a child in C24.
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useNavigation, type NavigationProp, type ParamListBase } from '@react-navigation/native';
import type { TFunction } from 'i18next';
import type { GradeSubject, StudentGrades } from '../../../api/types/grades';
import { BarChart } from '../../../components/data-display/BarChart';
import { ProgressRow } from '../../../components/data-display/ProgressRow';
import { ScoreRing } from '../../../components/data-display/ScoreRing';
import { SectionHeader } from '../../../components/data-display/SectionHeader';
import { Callout } from '../../../components/feedback/Callout';
import { Screen } from '../../../components/layout/Screen';
import { Button } from '../../../components/primitives/Button';
import { Card } from '../../../components/primitives/Card';
import { StatusBadge } from '../../../components/primitives/StatusBadge';
import { Text } from '../../../components/primitives/Text';
import { useCopyContext } from '../../../hooks/useRole';
import { useStudentScope, withChildName } from '../../../hooks/useStudentScope';
import { useTheme } from '../../../theme';
import { subjectCodeFor } from '../../../utils/subjectCodes';
import { useStudentGrades } from '../api';
import { SubjectMarksSheet, type SubjectSheetTarget } from '../components/SubjectMarksSheet';

export function GradesScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const scope = useStudentScope();
  const { studentId } = scope;
  const copy = useCopyContext();
  const grades = useStudentGrades(studentId);
  const [sheet, setSheet] = useState<SubjectSheetTarget | null>(null);
  const navigation = useNavigation<NavigationProp<ParamListBase>>();

  return (
    <>
      <Screen
        testID="grades"
        header={{ title: t('grades.title', copy), subtitle: withChildName(scope, t('grades.subtitle')) }}
        query={grades}
        isEmpty={(d: StudentGrades) => d.subjects.length === 0}
        empty={{ icon: 'chart-column', title: t('grades.empty.title'), message: t('grades.empty.message', copy) }}
        skeleton={{ variant: 'card', count: 3 }}
      >
        {(g: StudentGrades) => (
          <View style={{ gap: theme.space[4] }}>
            {g.calculationStatus && g.calculationStatus !== 'ready' ? (
              <Callout
                tone="info"
                icon="clock"
                title={t(`grades.calc.${g.calculationStatus}.title`)}
                text={t(`grades.calc.${g.calculationStatus}.text`)}
                testID="grades.calculation"
              />
            ) : null}
            <Card testID="grades.hero">
              <ScoreRing
                testID="grades.ring"
                value={g.generalAverage}
                mention={g.mention}
                rank={g.rank ?? undefined}
                classSize={g.classSize ?? undefined}
                chipsLabel={t('grades.subjectsCount', { count: g.subjects.length })}
                chips={
                  <StatusBadge
                    label={t('grades.subjectsCount', { count: g.subjects.length })}
                    tone="neutral"
                    size="S"
                    testID="grades.subjectsCount"
                  />
                }
              />
            </Card>
            <Card testID="grades.progress">
              <BarChart
                testID="grades.chart"
                points={[
                  ...g.trend.map(p => ({ label: p.term, value: p.average })),
                  ...(g.generalAverage == null ? [] : [{ label: t('grades.thisTerm'), value: g.generalAverage }]),
                ]}
                delta={g.deltaFromLastTerm}
              />
            </Card>
            <SectionHeader title={t('grades.bySubject')} hint={t('grades.tapForDetail')} testID="grades.bySubject" />
            <Card style={[styles.list, styles.flush, { paddingVertical: theme.space[1] }]} testID="grades.subjects">
              {g.subjects.map((s, i) => (
                <View key={s.subjectId}>
                  {i > 0 ? (
                    <View style={{ height: theme.layout.hairline, backgroundColor: theme.colors.border, marginStart: theme.space[4] }} />
                  ) : null}
                  <ProgressRow
                    testID={`grades.subject.${s.subjectId}`}
                    code={subjectCodeFor(s.name, s.code)}
                    title={s.name}
                    meta={metaOf(s, t)}
                    value={s.average}
                    mention={s.mention}
                    accessibilityHint={t('grades.openSubjectHint')}
                    onPress={() => setSheet({ subjectId: s.subjectId, name: s.name, code: s.code ?? undefined })}
                  />
                </View>
              ))}
            </Card>
            <Text variant="caption" color="textMuted" align="center" testID="grades.scale">
              {t('grades.scaleNote')}
            </Text>
            <Button
              label={t('grades.viewReportCards')}
              variant="secondary"
              icon="file-text"
              onPress={() => navigation.navigate('reportCards')}
              testID="grades.reportCards"
            />
          </View>
        )}
      </Screen>
      <SubjectMarksSheet target={sheet} studentId={studentId} onClose={() => setSheet(null)} />
    </>
  );
}

function metaOf(s: GradeSubject, t: TFunction): string | undefined {
  if (s.coefficient === 0) {
    return t('grades.notCounted');
  }
  return s.marks == null ? undefined : t('grades.marksCount', { count: s.marks });
}

const styles = StyleSheet.create({
  flush: { paddingHorizontal: 0 },
  list: { overflow: 'hidden' },
});
