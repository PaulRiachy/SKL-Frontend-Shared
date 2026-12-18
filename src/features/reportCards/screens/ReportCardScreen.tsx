// #17 Report card (spec-screens #17, prototype S `reportcard` @1861, openRC @2076). A back stack screen in the
// reportCards key. Top to bottom: the school header (cedar tile, Al-Arz School / مدرسة الأرز, the year) with
// Student · ID · Class · term; the subjects (chip, name, teacher, the mark in tone, the class average, the
// teacher's comment in its own script and direction); the summary (ScoreRing: general average, the API's
// mention, rank only when sent) with attendance (server line), conduct and effort; the homeroom comment and
// the two signatures (coordinator "Pending" until approved); "Download PDF" at the end. The PDF link is fetched
// on tap (spec #51, short-lived), 503 is retried once by the hook, then a toast offers Retry. 403
// REPORT_CARD_LOCKED shows the error state (no preview in v1). Parents acknowledge it above the PDF button (#18).
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useRoute, type RouteProp } from '@react-navigation/native';
import { errorMessageKey } from '../../../api/errors';
import type { ReportCard } from '../../../api/types/reportCards';
import { KeyValueCard } from '../../../components/data-display/KeyValueCard';
import { ScoreRing } from '../../../components/data-display/ScoreRing';
import { SectionHeader } from '../../../components/data-display/SectionHeader';
import { toneFor20 } from '../../../components/domain/ExamRow';
import { Screen } from '../../../components/layout/Screen';
import { CedarMark } from '../../../components/navigation/CedarMark';
import { useToast } from '../../../components/overlays/Toast';
import { Button } from '../../../components/primitives/Button';
import { Card } from '../../../components/primitives/Card';
import { StatusBadge, toneColors } from '../../../components/primitives/StatusBadge';
import { SubjectAvatar } from '../../../components/primitives/SubjectAvatar';
import { Text } from '../../../components/primitives/Text';
import { useLargeText, useTextWidth } from '../../../hooks/useLargeText';
import { isoLTR } from '../../../i18n/isoLTR';
import { useLanguage } from '../../../i18n/I18nProvider';
import { alignForScript } from '../../../i18n/scriptAlign';
import { subjectCodeFor } from '../../../utils/subjectCodes';
import { openExternal } from '../../../services/openExternal';
import { hasArabic, useTheme } from '../../../theme';
import { formatAverage } from '../../../utils/format';
import { haptics } from '../../../utils/haptics';
import { isRenderTimeout, useReportCard, useReportCardPdf } from '../api';
import { AcknowledgeReportSheet } from '../components/AcknowledgeReportSheet';
import type { ReportCardRouteParams } from './ReportCardsScreen';

export function ReportCardScreen() {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const ltr = (v: string) => (language === 'ar' ? isoLTR(v) : v);
  const route = useRoute<RouteProp<{ detail: ReportCardRouteParams }, 'detail'>>();
  const reportCardId = route.params?.reportCardId;
  const card = useReportCard(reportCardId);
  const d = card.data;
  return (
    <Screen
      testID="reportCard"
      header={{
        title: d ? t('reportCards.detail.title', { term: d.term }) : t('reportCards.title'),
        subtitle: d ? t('reportCards.detail.subtitle', { class: ltr(d.class), year: ltr(d.year) }) : undefined,
        leading: 'back',
      }}
      query={card}
      skeleton={{ variant: 'card', count: 3 }}
    >
      {(rc: ReportCard) => <Body rc={rc} />}
    </Screen>
  );
}

function Body({ rc }: { rc: ReportCard }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { language } = useLanguage();
  const toast = useToast();
  const pdf = useReportCardPdf();
  const [signing, setSigning] = useState(false);
  // `acknowledged` is null for students.
  const toAcknowledge = rc.acknowledged === false;
  const large = useLargeText();
  const numWidth = useTextWidth(theme.layout.numColumn);
  const ltr = (s: string) => (language === 'ar' ? isoLTR(s) : s);
  const avg = (n: number | null | undefined) => (n == null ? '–' : formatAverage(n, language));
  const toneOf = (n: number | null | undefined) => (n == null ? toneColors.neutral : toneColors[toneFor20(n)]);
  const hairline = { borderTopWidth: theme.layout.hairline, borderTopColor: theme.colors.border };

  const download = () => {
    pdf
      .mutateAsync(rc.id)
      .then(link => openExternal(link.url))
      .then(() => {
        haptics.light();
        toast.show({ tone: 'success', message: t('reportCards.detail.pdfOpened') });
      })
      .catch(e => {
        haptics.error();
        toast.show({
          tone: 'error',
          message: t(isRenderTimeout(e) ? 'errors.RENDER_TIMEOUT' : errorMessageKey(e)),
          action: { label: t('common.retry'), onPress: download },
        });
      });
  };

  const year = <StatusBadge label={ltr(rc.year)} tone="info" size="S" testID="reportCard.year" />;

  return (
    <View style={{ gap: theme.space[4] }}>
      {/* School header */}
      <Card testID="reportCard.header">
        <View style={[styles.row, { gap: theme.space[3] }]}>
          <View
            style={[
              styles.centre,
              { width: theme.layout.brandTile.box, height: theme.layout.brandTile.box, borderRadius: theme.radius.input, backgroundColor: theme.colors.accentFill },
            ]}
          >
            <CedarMark size={theme.layout.brandTile.logo} logo testID="reportCard.logo" />
          </View>
          <View style={styles.flex}>
            <Text variant="body" weight={800}>
              {rc.school.name}
            </Text>
            <Text variant="bodySmall" color="textMuted">
              {rc.school.nameAr}
            </Text>
            {large ? <View style={[styles.row, { marginTop: theme.space[1] }]}>{year}</View> : null}
          </View>
          {large ? null : year}
        </View>
        <View style={[large ? styles.stacked : styles.row, hairline, { marginTop: theme.space[3], paddingTop: theme.space[3], gap: theme.space[3] }]}>
          {[
            { k: 'student', label: t('reportCards.detail.student'), value: rc.student.fullName },
            { k: 'id', label: t('reportCards.detail.id'), value: ltr(rc.student.studentNo) },
            { k: 'classTerm', label: t('reportCards.detail.classTerm'), value: `${ltr(rc.class)} · ${rc.term}` },
          ].map(f => (
            <View key={f.k} style={large ? null : styles.flex} accessible accessibilityLabel={`${f.label}: ${f.value}`}>
              <Text variant="caption" color="textMuted">
                {f.label}
              </Text>
              <Text variant="bodySmall" weight={700}>
                {f.value}
              </Text>
            </View>
          ))}
        </View>
      </Card>

      {/* Subjects */}
      <Card style={[styles.flush, { paddingVertical: theme.space[1] }]} testID="reportCard.subjects">
        {/* Large text: each subject names its two marks on a second line, so the column heads go. */}
        {large ? null : (
        <View
          style={[styles.row, { paddingHorizontal: theme.space[4], paddingVertical: theme.space[2], gap: theme.space[3] }]}
          importantForAccessibility="no-hide-descendants"
          accessibilityElementsHidden
        >
          <Text variant="overline" color="textMuted" style={styles.flex}>
            {t('reportCards.detail.subject')}
          </Text>
          <View style={[styles.num, { minWidth: numWidth }]}>
            <Text variant="overline" color="textMuted">
              {t('reportCards.detail.mark')}
            </Text>
          </View>
          <View style={[styles.num, { minWidth: numWidth }]}>
            <Text variant="overline" color="textMuted">
              {t('reportCards.detail.classAverage')}
            </Text>
          </View>
        </View>
        )}
        {rc.subjects.map((s, i) => {
          const rtlComment = hasArabic(s.comment ?? '');
          const code = subjectCodeFor(s.name);
          return (
            <View
              key={s.subjectId ?? `${s.name}-${i}`}
              testID={`reportCard.subject.${s.subjectId ?? i}`}
              accessible
              accessibilityLabel={t('reportCards.detail.subjectRow', {
                subject: s.name,
                teacher: s.teacher ?? '',
                mark: avg(s.mark),
                classAverage: avg(s.classAverage),
                comment: s.comment ?? '',
              })}
              style={[{ paddingHorizontal: theme.space[4], paddingVertical: theme.space[3], gap: theme.space[2] }, hairline]}
            >
              <View style={[styles.row, { gap: theme.space[3] }]}>
                <SubjectAvatar code={code} size={32} />
                <View style={styles.flex}>
                  <Text variant="body" weight={700}>
                    {s.name}
                  </Text>
                  <Text variant="caption" color="textMuted">
                    {s.teacher}
                  </Text>
                  {large ? (
                    <View style={[styles.row, styles.wrap, { columnGap: theme.space[3], marginTop: theme.space[1] }]}>
                      <Text variant="body" weight={800} tabular color={toneOf(s.mark).fg}>
                        {`${t('reportCards.detail.mark')} ${avg(s.mark)}`}
                      </Text>
                      <Text variant="bodySmall" color="textMuted" tabular>
                        {`${t('reportCards.detail.classAverage')} ${avg(s.classAverage)}`}
                      </Text>
                    </View>
                  ) : null}
                </View>
                {large ? null : (
                <>
                <View style={[styles.num, { minWidth: numWidth }]}>
                  <Text variant="body" weight={800} tabular color={toneOf(s.mark).fg}>
                    {avg(s.mark)}
                  </Text>
                </View>
                <View style={[styles.num, { minWidth: numWidth }]}>
                  <Text variant="bodySmall" color="textMuted" tabular>
                    {avg(s.classAverage)}
                  </Text>
                </View>
                </>
                )}
              </View>
              {s.comment ? (
                <Text
                  variant="bodySmall"
                  color="textMuted"
                  // A comment sits on the side of its own script (prototype dir="rtl"), i18n/scriptAlign.
                  style={rtlComment ? styles.rtl : styles.ltr}
                  align={alignForScript(s.comment)}
                >
                  {s.comment}
                </Text>
              ) : null}
            </View>
          );
        })}
      </Card>

      {/* Summary */}
      <Card testID="reportCard.summary">
        <ScoreRing testID="reportCard.ring" size="S" value={rc.generalAverage} mention={rc.mention} rank={rc.rank ?? undefined} classSize={rc.classSize ?? undefined} />
        {/* Parents only (null for students). */}
        {rc.acknowledged == null ? null : (
          <View style={[styles.row, { marginTop: theme.space[3] }]}>
            <StatusBadge
              label={t(rc.acknowledged ? 'reportCards.acknowledged' : 'reportCards.toAcknowledge')}
              tone={rc.acknowledged ? 'success' : 'warning'}
              testID={`reportCard.${rc.acknowledged ? 'acknowledged' : 'toAcknowledge'}`}
            />
          </View>
        )}
      </Card>
      <KeyValueCard
        testID="reportCard.facts"
        rows={[
          { key: 'attendance', label: t('reportCards.detail.attendance'), value: rc.attendance },
          { key: 'conduct', label: t('reportCards.detail.conduct'), value: rc.conduct ?? '–' },
          { key: 'effort', label: t('reportCards.detail.effort'), value: rc.effort ?? '–' },
        ]}
      />

      {/* Homeroom comment and signatures */}
      <SectionHeader title={t('reportCards.detail.homeroomComment')} testID="reportCard.homeroomHeader" />
      <Card testID="reportCard.homeroom">
        <Text
          variant="body"
          style={hasArabic(rc.homeroom.comment ?? '') ? styles.rtl : styles.ltr}
          align={alignForScript(rc.homeroom.comment ?? '')}
          testID="reportCard.homeroomComment"
        >
          {rc.homeroom.comment ? (hasArabic(rc.homeroom.comment) || language === 'fr' ? `«${rc.homeroom.comment}»` : `“${rc.homeroom.comment}”`) : ''}
        </Text>
        <Text variant="bodySmall" color="textMuted" style={{ marginTop: theme.space[2] }}>
          {rc.homeroom.name ? `— ${rc.homeroom.name}` : ''}
        </Text>
        <View style={[large ? styles.stacked : styles.row, hairline, { marginTop: theme.space[3], paddingTop: theme.space[3], gap: theme.space[3] }]}>
          <View style={large ? null : styles.flex} accessible>
            <Text variant="bodySmall" weight={700}>
              {rc.homeroom.name}
            </Text>
            <Text variant="caption" color="textMuted">
              {t('reportCards.detail.homeroomRole')}
            </Text>
          </View>
          <View style={large ? null : styles.flex} accessible testID="reportCard.coordinator">
            <Text variant="bodySmall" weight={700}>
              {rc.coordinatorApproved ? rc.coordinator : t('reportCards.detail.pending')}
            </Text>
            <Text variant="caption" color="textMuted">
              {t('reportCards.detail.coordinatorRole')}
            </Text>
          </View>
          {/* Parents only: the parent's signature cell (prototype P @2747). */}
          {rc.acknowledged == null ? null : (
            <View style={large ? null : styles.flex} accessible testID="reportCard.parentSignature">
              <Text variant="bodySmall" weight={700}>
                {rc.acknowledged
                  ? [t('reportCards.acknowledged'), rc.acknowledgedBy].filter(Boolean).join(' · ')
                  : t('reportCards.detail.parentNotSigned')}
              </Text>
              <Text variant="caption" color="textMuted">
                {t('reportCards.detail.parentRole')}
              </Text>
            </View>
          )}
        </View>
      </Card>

      {toAcknowledge ? (
        <Button label={t('reportCards.sign.title')} icon="signature" onPress={() => setSigning(true)} testID="reportCard.acknowledge" />
      ) : null}
      <Button
        label={t('reportCards.detail.downloadPdf')}
        variant={toAcknowledge ? 'secondary' : 'primary'}
        icon="download"
        loading={pdf.isPending}
        onPress={download}
        fullWidth
        testID="reportCard.pdf"
      />
      {rc.version > 1 ? (
        <Text variant="caption" color="textMuted" align="center">
          {t('reportCards.detail.version', { version: rc.version })}
        </Text>
      ) : null}
      {rc.acknowledged == null ? null : <AcknowledgeReportSheet visible={signing} card={rc} onClose={() => setSigning(false)} />}
    </View>
  );
}

const styles = StyleSheet.create({
  flush: { paddingHorizontal: 0 },
  rtl: { writingDirection: 'rtl' },
  ltr: { writingDirection: 'ltr' },
  row: { flexDirection: 'row', alignItems: 'center' },
  stacked: { alignItems: 'stretch' },
  wrap: { flexWrap: 'wrap' },
  centre: { alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
  num: { alignItems: 'flex-end' },
});
