// Blueprint C42 ExamRow (with DateBadge). Exam timetable (#19), prototype `examList` @2083:
// - upcoming (`next` | `later`): DateBadge on the start side, then a card with the subject chip, the name,
//   "08:00–10:00 · Hall A", and at the end a countdown tag ("in 10 d", accent when next) over a
//   calendar-plus button (`onAddToCalendar`), both inside the card. Large text: they go under the text (C22). The card opens the exam sheet (`onPress`).
// - `done`: a card with the subject chip, the name, "Thu 23 Oct", and the result + an x/20 badge.
// The countdown is passed in (days from today, computed by the screen like the timetable's "Now").
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { HUGE_TEXT_SCALE, useLargeText } from '../../../hooks/useLargeText';
import { isoLTR } from '../../../i18n/isoLTR';
import { useLanguage } from '../../../i18n/I18nProvider';
import { useTheme } from '../../../theme';
import { formatDay, formatTimeRange } from '../../../utils/dates';
import { formatMark } from '../../../utils/format';
import { IconButton } from '../../primitives/IconButton';
import { StatusBadge, type StatusTone } from '../../primitives/StatusBadge';
import { SubjectAvatar } from '../../primitives/SubjectAvatar';
import { Text } from '../../primitives/Text';
import { usePressFeedback } from '../../primitives/usePressFeedback';
import { DateBadge } from '../DateBadge';

export type ExamRowState = 'next' | 'later' | 'done';

export interface ExamRowProps {
  /** School date 'YYYY-MM-DD'. */
  date: string;
  subject: string;
  /** CMS subject code for the chip (ADR-021); initials of the subject otherwise. */
  subjectCode?: string;
  /** Bell times 'HH:mm' (upcoming). */
  start?: string;
  end?: string;
  room?: string;
  /** Whole days from today (upcoming). */
  countdown?: number;
  state?: ExamRowState;
  /** Done: "35/40" and the mark out of 20. */
  result?: string;
  outOf20?: number;
  onPress?: () => void;
  onAddToCalendar?: () => void;
  testID?: string;
}

/** Prototype `tone20`: ≥ 12 ok, ≥ 10 warn, else bad. Display colour of an API mark, not a status (ADR-021). */
export function toneFor20(value: number): StatusTone {
  return value >= 12 ? 'success' : value >= 10 ? 'warning' : 'danger';
}

function codeOf(subject: string): string {
  return subject
    .split(/\s+/)
    .filter(w => /\p{L}/u.test(w))
    .slice(0, 2)
    .map(w => w[0])
    .join('')
    .toUpperCase();
}

export function ExamRow({
  date,
  subject,
  subjectCode,
  start,
  end,
  room,
  countdown,
  state = 'later',
  result,
  outOf20,
  onPress,
  onAddToCalendar,
  testID = 'examRow',
}: ExamRowProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { language } = useLanguage();
  const pressFeedback = usePressFeedback();
  const done = state === 'done';
  const large = useLargeText();
  const huge = useLargeText(HUGE_TEXT_SCALE);
  const ltr = (s: string) => (language === 'ar' ? isoLTR(s) : s);

  const time = start && end ? formatTimeRange(start, end, language) : undefined;
  const meta = done ? formatDay(date, language, 'medium') : [time, room ? ltr(room) : undefined].filter(Boolean).join(' · ');
  const countdownLabel =
    countdown == null ? undefined : countdown <= 0 ? t('exams.examToday') : t('exams.inDays', { count: countdown });
  const scoreLabel = outOf20 != null ? formatMark(outOf20, language) : undefined;
  const label = [
    subject,
    formatDay(date, language, 'long'),
    done ? undefined : meta,
    done ? result : countdownLabel,
    done ? scoreLabel : undefined,
  ]
    .filter(Boolean)
    .join(', ');

  const calendar = onAddToCalendar ? (
    <IconButton
      icon="calendar-plus"
      variant="plain"
      onPress={onAddToCalendar}
      accessibilityLabel={t('exams.addToCalendarFor', { name: subject })}
      testID={`${testID}.addToCalendar`}
    />
  ) : null;
  const marks = done ? (
    <>
      {result ? (
        <Text variant="body" weight={800} tabular>
          {ltr(result)}
        </Text>
      ) : null}
      {outOf20 != null && scoreLabel ? (
        <StatusBadge label={scoreLabel} tone={toneFor20(outOf20)} size="S" testID={`${testID}.score`} />
      ) : null}
    </>
  ) : countdownLabel ? (
    <StatusBadge label={countdownLabel} tone={state === 'next' ? 'info' : 'neutral'} size="S" testID={`${testID}.countdown`} />
  ) : null;

  // The card holds two siblings, never a button inside a button: the row (opens the exam) and the calendar button.
  const card = (
    <View
      style={[
        large ? null : styles.card,
        {
          gap: large ? theme.space[1] : theme.space[3],
          padding: theme.space[3],
          borderRadius: theme.radius.card,
          backgroundColor: theme.colors.surface,
          borderWidth: theme.layout.hairline,
          borderColor: theme.colors.border,
        },
      ]}
    >
      <Pressable
        testID={`${testID}.card`}
        onPress={onPress}
        disabled={!onPress}
        accessible
        accessibilityRole={onPress ? 'button' : undefined}
        accessibilityLabel={label}
        accessibilityHint={onPress ? t('exams.openExam') : undefined}
        style={({ pressed }) => [styles.card, large ? null : styles.grow, { gap: theme.space[3] }, onPress ? pressFeedback(pressed) : null]}
      >
        <SubjectAvatar code={subjectCode ?? codeOf(subject)} size={40} />
        <View style={styles.text}>
          <Text variant="body" weight={800}>
            {subject}
          </Text>
          <Text variant="bodySmall" color="textMuted" tabular>
            {meta}
          </Text>
          {large ? <View style={[styles.under, { gap: theme.space[2], marginTop: theme.space[1] }]}>{marks}</View> : null}
        </View>
        {!large && done ? <View style={[styles.end, { gap: theme.space[1] }]}>{marks}</View> : null}
      </Pressable>
      {done ? null : large ? (
        calendar
      ) : (
        <View style={styles.end}>
          {/* Part of the row for a finger; its text is already in the row's label. */}
          <Pressable onPress={onPress} disabled={!onPress} accessible={false} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
            {marks}
          </Pressable>
          {calendar}
        </View>
      )}
    </View>
  );

  if (done) {
    return <View testID={testID}>{card}</View>;
  }

  return (
    // Huge text: the date goes above the card, or "Mathematics" breaks mid-word beside it.
    <View testID={testID} style={[huge ? styles.stacked : styles.row, { gap: theme.space[2] }]}>
      <DateBadge date={date} variant={state === 'next' ? 'next' : 'later'} testID={`${testID}.date`} />
      <View style={huge ? styles.full : styles.grow}>{card}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  grow: { flex: 1 },
  stacked: { alignItems: 'flex-start' },
  full: { alignSelf: 'stretch' },
  card: { flexDirection: 'row', alignItems: 'center' },
  text: { flex: 1, minWidth: 0 },
  end: { alignItems: 'flex-end' },
  under: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' },
});
