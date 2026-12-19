// Blueprint C07 ChildCard. Parent child-switcher sheet. One row per linked child (GET /me/children).
// Prototype (P:3124): card radius 20, padding 16; selected = 1.5 accent border + accent-soft fill.
// Avatar in the child's `avatarColor`, name 800, "class · #number", then tags: today's attendance
// (present/late/absent, or "not marked yet" when null) and the term average. Trailing: "Selected" or a chevron.
// Values are displayed as the API sends them (the average is formatted, never computed).
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { ChildSummary } from '../../../api/types/config';
import { useLargeText } from '../../../hooks/useLargeText';
import { useLanguage } from '../../../i18n/I18nProvider';
import { isoLTR } from '../../../i18n/isoLTR';
import { onSubjectFor, useTheme } from '../../../theme';
import { formatAverage } from '../../../utils/format';
import { Icon } from '../../primitives/Icon';
import { StatusBadge, statusTone } from '../../primitives/StatusBadge';
import { Text } from '../../primitives/Text';
import { InitialsAvatar, initialsOf } from '../InitialsAvatar';

export type ChildCardChild = Pick<
  ChildSummary,
  'studentId' | 'fullName' | 'className' | 'studentNumber' | 'avatarColor' | 'attendanceToday' | 'termAverage'
>;

export interface ChildCardProps {
  child: ChildCardChild;
  selected?: boolean;
  onPress: () => void;
  testID?: string;
}

export function ChildCard({ child, selected = false, onPress, testID }: ChildCardProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { language } = useLanguage();
  // Large text: nothing is cut, and "Selected" goes under the tags.
  const large = useLargeText();
  const id = testID ?? `childCard.${child.studentId}`;
  const number = t('home.child.number', { number: language === 'ar' ? isoLTR(child.studentNumber) : child.studentNumber });
  const attendance = child.attendanceToday;
  const attendanceLabel = attendance ? t(`common.attendance.${attendance}`) : t('home.child.noAttendance');
  const mark = child.termAverage == null ? null : `${formatAverage(child.termAverage, language)}/20`;
  const average = mark == null ? null : t('home.child.average', { value: language === 'ar' ? isoLTR(mark) : mark });
  const a11yLabel = [child.fullName, child.className, number, attendanceLabel, average].filter(Boolean).join(', ');

  const selectedLabel = (
    <Text variant="caption" weight={800} color="accent" testID={`${id}.selected`}>
      {t('home.child.selected')}
    </Text>
  );

  return (
    <Pressable
      testID={id}
      accessibilityRole="radio"
      accessibilityLabel={a11yLabel}
      accessibilityState={{ checked: selected, selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        {
          gap: theme.space[3],
          padding: theme.space.cardPadding,
          borderRadius: theme.radius.card,
          borderWidth: selected ? theme.layout.focusBorder : theme.layout.hairline,
          borderColor: selected ? theme.colors.accent : theme.colors.border,
          backgroundColor: selected ? theme.colors.accentSoft : theme.colors.surface,
        },
        pressed && !selected ? { backgroundColor: theme.colors.bg } : null,
      ]}
    >
      <InitialsAvatar
        initials={initialsOf(child.fullName)}
        // The backend sends no colour yet (null): the avatar falls back to the accent.
        bg="accentFill"
        fg="onAccentFill"
        bgColor={child.avatarColor ?? undefined}
        fgColor={child.avatarColor ? onSubjectFor(child.avatarColor) : undefined}
      />
      <View style={[styles.grow, { gap: theme.space[1] }]}>
        <Text weight={800} numberOfLines={large ? undefined : 1}>
          {child.fullName}
        </Text>
        <Text variant="caption" color="textMuted" numberOfLines={large ? undefined : 1}>
          {`${child.className} · ${number}`}
        </Text>
        <View style={[styles.wrap, { gap: theme.space[2], marginTop: theme.space[1] }]}>
          <StatusBadge label={attendanceLabel} tone={attendance ? statusTone(attendance) : 'neutral'} testID={`${id}.attendance`} />
          {average ? <StatusBadge label={average} tone="info" testID={`${id}.average`} /> : null}
        </View>
        {selected && large ? selectedLabel : null}
      </View>
      {selected ? (
        large ? null : selectedLabel
      ) : (
        <Icon name="chevron-right" color="textMuted" />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  grow: { flex: 1 },
});
