// Blueprint C52 HomeworkCard. Homework list #12 (student, parent), prototype `hwCard` / `hwStatusTag` @2041.
// - Row 1: SubjectAvatar, the title, the status badge on the end side.
// - "Mathematics · Ms. Khoury".
// - By status: missing "Overdue since Tue 10 Nov" (danger) + "Reminder sent to your parent · Wed 11 Nov";
//   to do "Due Wed 18 Nov · in 2 days"; handed in "Handed in Thu 12 Nov · on time | late".
// - Returned for redo (spec #37, not in the prototype): the teacher's reason.
// - Marked: the score badge (tone from the mark out of 20, as the prototype's tone20) and the feedback.
// - Container: the Card look (surface, radius 20, soft shadow / dark border); missing: danger tint and border
//   (prototype `.hw-missing`).
// Labels (title, subject, teacher, feedback, reason) come from the server as-is (ADR-020).
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import type { StudentHomeworkItem } from '../../../api/types/homework';
import { useLargeText } from '../../../hooks/useLargeText';
import { useCopyContext } from '../../../hooks/useRole';
import { useLanguage } from '../../../i18n/I18nProvider';
import type { Language } from '../../../i18n/languages';
import { useTheme } from '../../../theme';
import { beirutDay, daysBetween, formatDay } from '../../../utils/dates';
import { formatMark } from '../../../utils/format';
import { subjectCodeFor } from '../../../utils/subjectCodes';
import { StatusBadge, type StatusTone } from '../../primitives/StatusBadge';
import { SubjectAvatar } from '../../primitives/SubjectAvatar';
import { Text } from '../../primitives/Text';
import { usePressFeedback } from '../../primitives/usePressFeedback';
import { toneFor20 } from '../ExamRow';
import { FeedbackBlock } from '../FeedbackBlock';

export type HomeworkCardItem = Pick<
  StudentHomeworkItem,
  | 'homeworkId'
  | 'title'
  | 'subject'
  | 'subjectCode'
  | 'teacher'
  | 'dueAt'
  | 'status'
  | 'submittedAt'
  | 'late'
  | 'score'
  | 'maxScore'
  | 'feedback'
  | 'feedbackBy'
  | 'reminderSentAt'
  | 'redo'
>;

export interface HomeworkCardProps {
  homework: HomeworkCardItem;
  /** Today in Beirut ('YYYY-MM-DD'), for "in 2 days" and "Due tomorrow". */
  today: string;
  onPress?: () => void;
  testID?: string;
}

/** Whole school days from today to the due day (Beirut). */
export function daysUntilDue(dueAt: string, today: string): number {
  return daysBetween(today, beirutDay(dueAt));
}

/** "today" · "tomorrow" · weekday within a week · "Wed 25 Nov" (prototype `dueShort`). */
export function dueShort(dueAt: string, today: string, lang: Language, t: TFunction): string {
  const n = daysUntilDue(dueAt, today);
  if (n === 0) {
    return t('common.today');
  }
  if (n === 1) {
    return t('common.tomorrow');
  }
  return n > 1 && n < 7 ? formatDay(beirutDay(dueAt), lang, 'weekday') : formatDay(beirutDay(dueAt), lang, 'short');
}

/** The status badge (prototype `hwStatusTag`). */
export function homeworkStatusBadge(
  hw: Pick<HomeworkCardItem, 'status' | 'late' | 'score' | 'maxScore' | 'dueAt'>,
  today: string,
  lang: Language,
  t: TFunction,
): { label: string; tone: StatusTone } {
  switch (hw.status) {
    case 'missing':
      return { label: t('common.homework.missing'), tone: 'danger' };
    case 'submitted':
      return hw.late ? { label: t('common.homework.submittedLate'), tone: 'warning' } : { label: t('common.homework.submitted'), tone: 'neutral' };
    case 'marked':
      if (hw.score != null && hw.maxScore) {
        return { label: formatMark(hw.score, lang, hw.maxScore), tone: toneFor20((hw.score / hw.maxScore) * 20) };
      }
      return { label: t('common.homework.marked'), tone: 'success' };
    case 'todo':
      return {
        label: t('homework.dueShort', { day: dueShort(hw.dueAt, today, lang, t) }),
        tone: daysUntilDue(hw.dueAt, today) <= 2 ? 'warning' : 'info',
      };
  }
}

export function HomeworkCard({ homework: hw, today, onPress, testID = 'homeworkCard' }: HomeworkCardProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { language } = useLanguage();
  const copy = useCopyContext();
  const pressFeedback = usePressFeedback();
  const large = useLargeText();
  const missing = hw.status === 'missing';
  const handedIn = hw.status === 'submitted' || hw.status === 'marked';
  const badge = homeworkStatusBadge(hw, today, language, t);
  const dueDay = formatDay(beirutDay(hw.dueAt), language, 'short');
  const days = daysUntilDue(hw.dueAt, today);

  let line: React.ReactNode = null;
  let lineText = '';
  if (missing) {
    const overdue = t('homework.overdueSince', { date: dueDay });
    const reminder = hw.reminderSentAt
      ? t('homework.reminderSent', { ...copy, date: formatDay(beirutDay(hw.reminderSentAt), language, 'short') })
      : undefined;
    lineText = [overdue, reminder].filter(Boolean).join(' · ');
    line = (
      <Text variant="caption" color="textMuted">
        <Text variant="caption" weight={700} color="dangerOn">
          {overdue}
        </Text>
        {reminder ? ` · ${reminder}` : null}
      </Text>
    );
  } else if (hw.status === 'todo') {
    const when = days === 0 ? t('homework.dueToday') : days > 0 ? t('homework.inDays', { count: days }) : undefined;
    lineText = [t('homework.due', { date: dueDay }), when]
      .filter(Boolean)
      .join(' · ');
    line = (
      <Text variant="caption" color="textMuted">
        {lineText}
      </Text>
    );
  } else if (handedIn && hw.submittedAt) {
    const handed = t('homework.handedIn', { date: formatDay(beirutDay(hw.submittedAt), language, 'short') });
    const timing = hw.late ? t('homework.late') : t('homework.onTime');
    lineText = `${handed} · ${timing}`;
    line = (
      <Text variant="caption" color="textMuted">
        {`${handed} · `}
        <Text variant="caption" weight={hw.late ? 700 : undefined} color={hw.late ? 'warningOn' : 'textMuted'}>
          {timing}
        </Text>
      </Text>
    );
  }

  const redo = !handedIn && hw.redo ? t('homework.redoReason', { reason: hw.redo.reason }) : undefined;
  const subjectLine = hw.teacher ? `${hw.subject} · ${hw.teacher}` : hw.subject;
  const feedback =
    hw.status === 'marked' && hw.feedback
      ? `${hw.feedbackBy ? t('homework.feedbackBy', { author: hw.feedbackBy }) : t('homework.feedback')}: ${hw.feedback}`
      : undefined;
  const statusBadge = <StatusBadge label={badge.label} tone={badge.tone} size="S" testID={`${testID}.status`} />;
  const label = [hw.title, subjectLine, badge.label, lineText, redo, feedback].filter(Boolean).join(', ');

  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={label}
      accessibilityHint={onPress ? t('homework.openHint') : undefined}
      style={({ pressed }) => [
        {
          gap: theme.space[2],
          padding: theme.space.cardPadding,
          borderRadius: theme.radius.card,
          backgroundColor: missing ? theme.colors.dangerSoft : theme.colors.surface,
        },
        // Prototype `.card`: soft shadow (border in dark, elevation token); `.hw-missing`: danger tint + border.
        missing ? { borderWidth: theme.layout.hairline, borderColor: theme.colors.danger } : theme.elevation.card,
        onPress ? pressFeedback(pressed) : null,
      ]}
    >
      <View style={[styles.row, { gap: theme.space[3] }]}>
        <SubjectAvatar code={subjectCodeFor(hw.subject, hw.subjectCode)} size={40} />
        <View style={[styles.text, { gap: theme.space[1] }]}>
          <Text variant="body" weight={800}>
            {hw.title}
          </Text>
          <Text variant="bodySmall" color="textMuted">
            {subjectLine}
          </Text>
          {line}
          {large ? <View style={styles.under}>{statusBadge}</View> : null}
        </View>
        {large ? null : statusBadge}
      </View>
      {redo ? (
        <Text variant="caption" weight={700} color="warningOn" testID={`${testID}.redo`}>
          {redo}
        </Text>
      ) : null}
      {hw.status === 'marked' && hw.feedback ? (
        // The card's label already reads it.
        <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          <FeedbackBlock author={hw.feedbackBy ?? undefined} text={hw.feedback} numberOfLines={3} testID={`${testID}.feedback`} />
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  text: { flex: 1, minWidth: 0 },
  under: { flexDirection: 'row' },
});
