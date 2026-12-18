// Blueprint C56 AgendaDayCard. Agenda (#22), prototype `agDayHTML` @1053: one card per section, each with
// an icon + overline heading, in this order:
//  1. Covered in class: "P2", subject chip, topic (bold), "Mathematics · Ms. Khoury", a paperclip pill with
//     the materials count. A row with a lessonId opens Class materials (`onOpenLesson`).
//     Today's periods that have not ended (`laterToday`) are chips under it: "Later today".
//  2. Homework: "Given today" and "Due today" rows with a status badge; a row opens the homework.
//  3. Notes for parents: accent bullets.
//  4. Teacher remark(s): a box with a start border in the remark tone, "Ms. Salameh · Concern", the text.
// The signature block is AgendaSignature (same folder). Topics, notes and remarks are teacher-written text in
// any language: each Text keeps its own direction (Android first-strong), so an Arabic topic reads RTL on
// an English screen (Blueprint 2.6). Nothing is computed here: statuses come from the API.
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { AgendaDay, AgendaHomework, AgendaPeriod, AgendaRemark } from '../../../api/types/agenda';
import { useLargeText } from '../../../hooks/useLargeText';
import { useLanguage } from '../../../i18n/I18nProvider';
import { useTheme, type ColorToken } from '../../../theme';
import { formatDay } from '../../../utils/dates';
import { subjectCodeFor } from '../../../utils/subjectCodes';
import { Card } from '../../primitives/Card';
import { Icon, type IconName } from '../../primitives/Icon';
import { StatusBadge, type StatusTone } from '../../primitives/StatusBadge';
import { SubjectAvatar } from '../../primitives/SubjectAvatar';
import { Text } from '../../primitives/Text';
import { usePressFeedback } from '../../primitives/usePressFeedback';

export interface AgendaDayCardProps {
  day: AgendaDay;
  onOpenLesson?: (lessonId: string, period: AgendaPeriod) => void;
  onOpenHomework?: (homeworkId: string) => void;
  testID?: string;
}

/** Homework status → badge (fixed tones). The agenda no longer says whether a hand-in was late (C41). */
export function homeworkBadge(hw: Pick<AgendaHomework, 'status'>): { key: string; tone: StatusTone } {
  const tone: Record<AgendaHomework['status'], StatusTone> = {
    todo: 'info',
    missing: 'danger',
    submitted: 'neutral',
    marked: 'success',
  };
  return { key: hw.status, tone: tone[hw.status] };
}

function Section({ icon, title, testID, children }: { icon: IconName; title: string; testID: string; children: React.ReactNode }) {
  const theme = useTheme();
  return (
    <Card testID={testID}>
      <View style={{ gap: theme.space[3] }}>
        <View style={[styles.row, { gap: theme.space[2] }]}>
          <Icon name={icon} size={theme.space[4]} color="textMuted" />
          <Text variant="overline" color="textMuted" accessibilityRole="header">
            {title}
          </Text>
        </View>
        {children}
      </View>
    </Card>
  );
}

function PressRow({
  onPress,
  accessibilityLabel,
  accessibilityHint,
  testID,
  children,
}: {
  onPress?: () => void;
  accessibilityLabel: string;
  accessibilityHint?: string;
  testID: string;
  children: React.ReactNode;
}) {
  const theme = useTheme();
  const pressFeedback = usePressFeedback();
  const row = [styles.row, { gap: theme.space[3], minHeight: theme.layout.minTouch }];
  if (!onPress) {
    // A plain View: TalkBack reads a disabled Pressable as "disabled".
    return (
      <View testID={testID} accessible accessibilityLabel={accessibilityLabel} style={row}>
        {children}
      </View>
    );
  }
  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      style={({ pressed }) => [row, pressFeedback(pressed)]}
    >
      {children}
    </Pressable>
  );
}

export function AgendaDayCard({ day, onOpenLesson, onOpenHomework, testID = 'agendaDay' }: AgendaDayCardProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { language } = useLanguage();
  const large = useLargeText();
  const covered = day.periods.filter(p => !p.laterToday);
  const later = day.periods.filter(p => p.laterToday);
  const hasHomework = day.homeworkGiven.length > 0 || day.homeworkDue.length > 0;

  const homeworkRow = (hw: AgendaHomework, kind: 'given' | 'due') => {
    const badge = homeworkBadge(hw);
    const status = t(`common.homework.${badge.key}`);
    const sub = kind === 'given' ? t('agenda.due', { date: formatDay(hw.due, language, 'medium') }) : undefined;
    return (
      <PressRow
        key={`${kind}.${hw.homeworkId}`}
        testID={`${testID}.homework.${kind}.${hw.homeworkId}`}
        onPress={onOpenHomework ? () => onOpenHomework(hw.homeworkId) : undefined}
        accessibilityLabel={[hw.title, sub, status].filter(Boolean).join(', ')}
        accessibilityHint={onOpenHomework ? t('agenda.openHomework') : undefined}
      >
        <View
          style={[
            styles.center,
            { width: theme.layout.avatar[32], height: theme.layout.avatar[32], borderRadius: theme.radius.badge, backgroundColor: theme.colors.accentSoft },
          ]}
        >
          <Icon name="book" color="accent" />
        </View>
        <View style={styles.grow}>
          <Text variant="bodySmall" weight={700}>
            {hw.title}
          </Text>
          {sub ? (
            <Text variant="caption" color="textMuted">
              {sub}
            </Text>
          ) : null}
          {large ? (
            <View style={[styles.row, { marginTop: theme.space[1] }]}>
              <StatusBadge label={status} tone={badge.tone} size="S" />
            </View>
          ) : null}
        </View>
        {large ? null : <StatusBadge label={status} tone={badge.tone} size="S" />}
      </PressRow>
    );
  };

  return (
    <View style={{ gap: theme.space[3] }} testID={testID}>
      {covered.length > 0 || later.length > 0 ? (
        <Section icon="book-open" title={t('agenda.covered')} testID={`${testID}.covered`}>
          {covered.map(p => {
            const canOpen = !!p.lessonId && !!onOpenLesson;
            const title = p.topic ?? p.subject;
            const files = p.materials ? (
                  <View
                    style={[
                      styles.row,
                      {
                        gap: theme.space[1],
                        paddingHorizontal: theme.space[2],
                        minHeight: theme.layout.statusBadge.S,
                        borderRadius: theme.radius.pill,
                        backgroundColor: theme.colors.accentSoft,
                      },
                    ]}
                  >
                    <Icon name="paperclip" size={theme.space[3]} color="accent" />
                    <Text variant="caption" weight={700} color="accent" tabular>
                      {String(p.materials)}
                    </Text>
                  </View>
                ) : null;
            return (
              <PressRow
                key={p.period}
                testID={`${testID}.period.${p.period}`}
                onPress={canOpen && p.lessonId ? () => onOpenLesson?.(p.lessonId as string, p) : undefined}
                accessibilityLabel={[
                  t('agenda.periodLabel', { n: p.period }),
                  p.subject,
                  p.topic,
                  p.teacher,
                  p.materials ? t('agenda.materials', { count: p.materials }) : undefined,
                ]
                  .filter(Boolean)
                  .join(', ')}
                accessibilityHint={canOpen ? t('agenda.openLesson') : undefined}
              >
                <Text variant="caption" weight={700} color="textMuted" tabular style={{ minWidth: theme.space[6] }}>
                  {t('agenda.period', { n: p.period })}
                </Text>
                <SubjectAvatar code={subjectCodeFor(p.subject)} size={32} />
                <View style={styles.grow}>
                  <Text variant="bodySmall" weight={700}>
                    {title}
                  </Text>
                  <Text variant="caption" color="textMuted">
                    {[p.subject, p.teacher].filter(Boolean).join(' · ')}
                  </Text>
                  {large && files ? <View style={[styles.row, { marginTop: theme.space[1] }]}>{files}</View> : null}
                </View>
                {large ? null : files}
              </PressRow>
            );
          })}
          {later.length > 0 ? (
            <View style={{ gap: theme.space[2] }} testID={`${testID}.laterToday`}>
              <Text variant="caption" weight={700} color="textMuted">
                {t('agenda.laterToday')}
              </Text>
              <View style={[styles.row, styles.wrap, { gap: theme.space[2] }]}>
                {later.map(p => (
                  <View
                    key={p.period}
                    accessible
                    accessibilityLabel={`${t('agenda.periodLabel', { n: p.period })}, ${p.subject}`}
                    style={[
                      styles.row,
                      {
                        gap: theme.space[1],
                        paddingEnd: theme.space[3],
                        paddingStart: theme.space[1],
                        paddingVertical: theme.space[1],
                        borderRadius: theme.radius.pill,
                        borderWidth: theme.layout.hairline,
                        borderColor: theme.colors.border,
                      },
                    ]}
                  >
                    <SubjectAvatar code={subjectCodeFor(p.subject)} size={32} />
                    <Text variant="caption" weight={600}>
                      {p.subject}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          ) : null}
        </Section>
      ) : null}

      {hasHomework ? (
        <Section icon="notebook-pen" title={t('agenda.homework')} testID={`${testID}.homework`}>
          {day.homeworkGiven.length > 0 ? (
            <View style={{ gap: theme.space[1] }}>
              <Text variant="caption" weight={700} color="textMuted">
                {t('agenda.givenToday')}
              </Text>
              {day.homeworkGiven.map(hw => homeworkRow(hw, 'given'))}
            </View>
          ) : null}
          {day.homeworkDue.length > 0 ? (
            <View style={{ gap: theme.space[1] }}>
              <Text variant="caption" weight={700} color="textMuted">
                {t('agenda.dueToday')}
              </Text>
              {day.homeworkDue.map(hw => homeworkRow(hw, 'due'))}
            </View>
          ) : null}
        </Section>
      ) : null}

      {day.notes.length > 0 ? (
        <Section icon="megaphone" title={t('agenda.notes')} testID={`${testID}.notes`}>
          {day.notes.map((note, i) => (
            <View key={i} style={[styles.row, styles.top, { gap: theme.space[2] }]}>
              <View
                style={{
                  width: theme.layout.bullet,
                  height: theme.layout.bullet,
                  borderRadius: theme.layout.bullet / 2,
                  marginTop: theme.space[2],
                  backgroundColor: theme.colors.accent,
                }}
              />
              <Text variant="bodySmall" style={styles.grow}>
                {note}
              </Text>
            </View>
          ))}
        </Section>
      ) : null}

      {day.remarks.length > 0 ? (
        <Section
          icon="message-square-text"
          title={t(day.remarks.length > 1 ? 'agenda.remarks' : 'agenda.remark')}
          testID={`${testID}.remarks`}
        >
          {day.remarks.map((r, i) => (
            <Remark key={i} remark={r} testID={`${testID}.remark.${i}`} />
          ))}
        </Section>
      ) : null}
    </View>
  );
}

const remarkTone: Record<AgendaRemark['type'], { tone: StatusTone; bar: ColorToken }> = {
  positive: { tone: 'success', bar: 'success' },
  concern: { tone: 'warning', bar: 'warning' },
};

function Remark({ remark, testID }: { remark: AgendaRemark; testID: string }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const tone = remarkTone[remark.type];
  const type = t(`agenda.remarkType.${remark.type}`);
  return (
    <View
      testID={testID}
      accessible
      accessibilityLabel={`${remark.by}, ${type}: ${remark.text}`}
      style={{
        gap: theme.space[1],
        padding: theme.space[3],
        borderRadius: theme.radius.input,
        borderStartWidth: theme.layout.statusBar,
        borderColor: theme.colors[tone.bar],
        backgroundColor: theme.colors.bg,
      }}
    >
      <View style={[styles.row, styles.wrap, { gap: theme.space[2] }]}>
        <Text variant="caption" weight={700}>
          {remark.by}
        </Text>
        <StatusBadge label={type} tone={tone.tone} size="S" />
      </View>
      <Text variant="bodySmall">{remark.text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  top: { alignItems: 'flex-start' },
  wrap: { flexWrap: 'wrap' },
  grow: { flex: 1, minWidth: 0 },
  center: { alignItems: 'center', justifyContent: 'center' },
});
