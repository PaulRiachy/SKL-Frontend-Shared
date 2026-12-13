// Blueprint C40 TimelineRow (period). Timetable, home "Now" and "Rest of today", teacher today's classes.
// Prototype (S home "Now" card + "Rest of today" rows): a start column (time over "P3"), the subject avatar,
// the subject name and "room · teacher". `now` adds the accent border and a "Now · ends 09:30" line;
// `past` dims the row; `joinUrl` adds a Join button (online lesson). Times are bell times, shown as is
// (tabular, LTR-isolated in Arabic). Pressable when `onPress` is given.
// `highlight` (home "Now" card, prototype S home + user design 2026-12-08): accent border, a caps tag
// "NOW · PERIOD 2" (or "NEXT · PERIOD 4") with "ends 09:30" / "starts 10:40" at the end, then the
// subject avatar, the subject and "Room 204 · Ms. Khoury". No time column.
// `timeOutside` (Timetable #06, prototype S `timetable` + user design 2026-12-08): the time column ("07:50"
// over "P1") sits outside the card, on the start side; the card holds the avatar, subject, "Room · teacher"
// and, at the end, a small "Now" tag or a small "Join" pill. Past rows dim their content; the card stays solid.
// Join is always a small accent pill (user review): a full Button was too heavy in a list row.
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { HUGE_TEXT_SCALE, useLargeText, useTextWidth } from '../../../hooks/useLargeText';
import { isoLTR } from '../../../i18n/isoLTR';
import { useLanguage } from '../../../i18n/I18nProvider';
import { useTheme } from '../../../theme';
import { formatTime } from '../../../utils/dates';
import { StatusBadge } from '../../primitives/StatusBadge';
import { SubjectAvatar } from '../../primitives/SubjectAvatar';
import { Text } from '../../primitives/Text';
import { usePressFeedback } from '../../primitives/usePressFeedback';

export interface TimelineRowProps {
  /** Bell time 'HH:mm'. */
  start: string;
  end?: string;
  period: number;
  subject: string;
  /** Subject code for the avatar (`M`, `En`). */
  code: string;
  /** Server colour for the code, when the CMS gives one. */
  color?: string | null;
  room?: string;
  /** Teacher (students/parents) or class (teachers). */
  person?: string;
  now?: boolean;
  /** Timetable layout: the time column outside the card, Now / Join at the card's end. */
  timeOutside?: boolean;
  /** Home card layout: 'now' (running) or 'next' (the next lesson today). Wins over `now`. */
  highlight?: 'now' | 'next';
  past?: boolean;
  joinUrl?: string;
  onJoin?: (url: string) => void;
  onPress?: () => void;
  testID?: string;
}

export function TimelineRow({
  start,
  end,
  period,
  subject,
  code,
  color,
  room,
  person,
  now = false,
  timeOutside = false,
  highlight,
  past = false,
  joinUrl,
  onJoin,
  onPress,
  testID = 'timelineRow',
}: TimelineRowProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { language } = useLanguage();
  const large = useLargeText();
  // Huge text: the time goes above the lesson instead of beside it, so the subject keeps a full line.
  const huge = useLargeText(HUGE_TEXT_SCALE);
  const timeWidth = useTextWidth(theme.layout.timeColumn);
  const ltr = (s: string) => (language === 'ar' ? isoLTR(s) : s);
  const time = ltr(formatTime(start));
  const periodLabel = t('timeline.period', { period });
  const detail = [room ? t('timeline.room', { room: ltr(room) }) : undefined, person].filter(Boolean).join(' · ');
  const endsLabel = (now || highlight === 'now') && end ? t('timeline.ends', { time: ltr(formatTime(end)) }) : undefined;
  const lead = highlight
    ? t(highlight === 'now' ? 'timeline.nowPeriod' : 'timeline.nextPeriod', { period })
    : [now ? t('timeline.now') : undefined, periodLabel].filter(Boolean).join(', ');
  const label = [lead, time, subject, detail, endsLabel, joinUrl ? t('timeline.online') : undefined]
    .filter(Boolean)
    .join(', ');

  // An online lesson has its own Join stop, so the row can't be one element: the text carries the row's label
  // and the time column is skipped (C22).
  const split = !!joinUrl && !onPress;
  const textA11y = split ? { accessible: true, accessibilityLabel: label } : null;
  const timeA11y = split ? ({ importantForAccessibility: 'no-hide-descendants', accessibilityElementsHidden: true } as const) : null;
  const joinPill =
    joinUrl && onJoin ? (
      <JoinPill
        onPress={() => onJoin(joinUrl)}
        testID={`${testID}.join`}
        accessibilityLabel={t('timeline.joinLabel', { subject })}
      />
    ) : null;
  const under = (node: React.ReactNode) =>
    large && node ? <View style={[styles.under, { marginTop: theme.space[2] }]}>{node}</View> : null;

  const highlighted = highlight ? (
    <View
      style={[
        // First: in dark mode the elevation is a border, which must not cover the accent one.
        theme.elevation.card,
        {
          gap: theme.space[3],
          padding: theme.space.cardPadding,
          borderRadius: theme.radius.card,
          backgroundColor: theme.colors.surface,
          borderWidth: theme.layout.focusBorder,
          borderColor: theme.colors.accent,
        },
      ]}
    >
      <View style={[styles.inline, styles.between, { gap: theme.space[2] }]} {...timeA11y}>
        <View
          testID={`${testID}.tag`}
          style={{
            paddingHorizontal: theme.space[2],
            paddingVertical: theme.space[1],
            borderRadius: theme.radius.badge,
            backgroundColor: theme.colors.accentSoft,
          }}
        >
          <Text variant="overline" color="accent">
            {t(highlight === 'now' ? 'timeline.nowPeriod' : 'timeline.nextPeriod', { period })}
          </Text>
        </View>
        <Text variant="caption" color="textMuted" tabular testID={`${testID}.when`}>
          {highlight === 'now'
            ? end
              ? t('timeline.ends', { time: ltr(formatTime(end)) })
              : null
            : t('timeline.starts', { time })}
        </Text>
      </View>
      <View style={[styles.row, { gap: theme.space[3] }]}>
        <SubjectAvatar code={code} color={color} size={40} />
        <View style={styles.grow}>
          <View {...textA11y}>
            <Text variant="body" weight={800}>
              {subject}
            </Text>
            {detail ? (
              <Text variant="caption" color="textMuted">
                {detail}
              </Text>
            ) : null}
          </View>
          {under(joinPill)}
        </View>
        {large ? null : joinPill}
      </View>
    </View>
  ) : null;

  // Past (timetable): dim the content only. Opacity on the elevated card itself renders as grey blocks on
  // Android in light mode (the shadow shows through), so the card stays solid.
  const dim = past ? { opacity: theme.layout.disabledOpacity } : null;
  const mark = now ? <AccentTag label={t('timeline.now')} testID={`${testID}.now`} /> : joinPill;
  const timeline = timeOutside ? (
    <View style={huge ? { gap: theme.space[1] } : [styles.row, styles.stretch, { gap: theme.space[3] }]}>
      <View style={[huge ? [styles.inline, { gap: theme.space[2] }] : [styles.time, styles.center, { width: timeWidth }], dim]} {...timeA11y}>
        <Text variant="bodySmall" weight={800} tabular>
          {time}
        </Text>
        <Text variant="caption" color="textMuted">
          {periodLabel}
        </Text>
      </View>
      <View
        style={[
          styles.row,
          huge ? null : styles.grow,
          theme.elevation.card,
          {
            gap: theme.space[3],
            minHeight: theme.layout.listRowMinHeight,
            paddingVertical: theme.space[3],
            paddingHorizontal: theme.space[3],
            borderRadius: theme.radius.button,
            backgroundColor: theme.colors.surface,
            borderWidth: now ? theme.layout.focusBorder : theme.layout.hairline,
            borderColor: now ? theme.colors.accent : theme.colors.border,
          },
        ]}
      >
        <View style={dim}>
          <SubjectAvatar code={code} color={color} size={40} />
        </View>
        <View style={[styles.grow, dim]}>
          <View {...textA11y}>
            <Text variant="body" weight={700}>
              {subject}
            </Text>
            {detail ? (
              <Text variant="caption" color="textMuted">
                {detail}
              </Text>
            ) : null}
          </View>
          {under(mark)}
        </View>
        {large ? null : mark}
      </View>
    </View>
  ) : null;

  const body = highlighted ?? timeline ?? (
    <View
      style={[
        huge ? null : styles.row,
        theme.elevation.card,
        {
          gap: huge ? theme.space[1] : theme.space[3],
          minHeight: theme.layout.listRowMinHeight,
          paddingVertical: theme.space[3],
          paddingHorizontal: theme.space.cardPadding,
          borderRadius: theme.radius.card,
          backgroundColor: theme.colors.surface,
        },
        now ? { borderWidth: theme.layout.focusBorder, borderColor: theme.colors.accent } : null,
        past ? { opacity: theme.layout.disabledOpacity } : null,
      ]}
    >
      <View style={huge ? [styles.inline, { gap: theme.space[2] }] : [styles.time, { minWidth: timeWidth }]} {...timeA11y}>
        <Text variant="bodySmall" weight={700} tabular>
          {time}
        </Text>
        <Text variant="caption" color="textMuted">
          {periodLabel}
        </Text>
      </View>
      <View style={[styles.row, huge ? null : styles.grow, { gap: theme.space[3] }]}>
      <SubjectAvatar code={code} color={color} size={40} />
      <View style={styles.grow}>
        <View {...textA11y}>
        {now ? (
          <View style={[styles.inline, { gap: theme.space[2], marginBottom: theme.space[1] }]}>
            <StatusBadge label={t('timeline.now')} tone="success" size="S" testID={`${testID}.now`} />
            {endsLabel ? (
              <Text variant="caption" color="textMuted" tabular>
                {endsLabel}
              </Text>
            ) : null}
          </View>
        ) : null}
        <Text variant="body" weight={700}>
          {subject}
        </Text>
        {detail ? (
          <Text variant="caption" color="textMuted">
            {detail}
          </Text>
        ) : null}
        </View>
        {under(joinPill)}
      </View>
      </View>
      {large ? null : joinPill}
    </View>
  );

  if (onPress) {
    return (
      <Pressable
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={onPress}
        style={({ pressed }) => ({ opacity: pressed ? theme.layout.pressedOpacity : 1 })}
      >
        {body}
      </Pressable>
    );
  }
  return (
    <View testID={testID} accessible={!split} accessibilityLabel={split ? undefined : label}>
      {body}
    </View>
  );
}

/** Small accent pill (prototype `.tag.a`): Now. */
function AccentTag({ label, testID }: { label: string; testID?: string }) {
  const theme = useTheme();
  return (
    <View
      testID={testID}
      style={{
        paddingHorizontal: theme.space[2],
        paddingVertical: theme.space[1] / 2,
        borderRadius: theme.radius.pill,
        backgroundColor: theme.colors.accentSoft,
      }}
    >
      <Text variant="caption" weight={700} color="accent">
        {label}
      </Text>
    </View>
  );
}

/** Small Join pill (prototype `.tag.a` "Join"); hitSlop keeps the 44 pt target. */
function JoinPill({ onPress, accessibilityLabel, testID }: { onPress: () => void; accessibilityLabel: string; testID: string }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const pressFeedback = usePressFeedback();
  const slop = (theme.layout.minTouch - theme.layout.statusBadge.M) / 2;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      hitSlop={{ top: slop, bottom: slop, left: theme.space[2], right: theme.space[2] }}
      style={({ pressed }) => [
        styles.center,
        {
          minHeight: theme.layout.statusBadge.M,
          paddingHorizontal: theme.space[3],
          borderRadius: theme.radius.pill,
          backgroundColor: theme.colors.accentSoft,
        },
        pressFeedback(pressed),
      ]}
    >
      <Text variant="caption" weight={700} color="accent">
        {t('timeline.join')}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  stretch: { alignItems: 'stretch' },
  center: { alignItems: 'center', justifyContent: 'center' },
  inline: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
  time: { alignItems: 'center' },
  under: { alignItems: 'flex-start' },
  grow: { flex: 1 },
  between: { justifyContent: 'space-between' },
});
