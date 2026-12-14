// Blueprint C57 MissedClassCard. Class materials #27 after an absence; prototype `.miss` (matLessonsHTML).
// - Warning tint: calendar-x icon, "Missed a class?", "You were absent on Fri 6 Nov (excused)".
// - One button per missed lesson ("Mathematics · Ch.3 Radicals — simplifying" + chevron): `onOpen(index)`
//   jumps to that lesson's card.
// The lesson labels come from the server as-is (ADR-020).
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { MissedLessons } from '../../../api/types/materials';
import { useCopyContext } from '../../../hooks/useRole';
import { useLanguage } from '../../../i18n/I18nProvider';
import { isoParts } from '../../../i18n/isoLTR';
import { useTheme } from '../../../theme';
import { formatDay } from '../../../utils/dates';
import { Icon } from '../../primitives/Icon';
import { Text } from '../../primitives/Text';
import { usePressFeedback } from '../../primitives/usePressFeedback';

export interface MissedClassCardProps {
  missed: MissedLessons;
  onOpen: (lessonIndex: number) => void;
  testID?: string;
}

export function MissedClassCard({ missed, onOpen, testID = 'missedClassCard' }: MissedClassCardProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { language } = useLanguage();
  const copy = useCopyContext();
  const pressFeedback = usePressFeedback();
  const reasonKey = missed.reason === 'excused' ? 'excused' : 'unexcused';
  const subtitle = t('materials.missedSubtitle', {
    ...copy,
    date: formatDay(missed.date, language, 'medium'),
    reason: t(`materials.missedReason.${reasonKey}`),
  });
  return (
    <View
      testID={testID}
      style={{
        padding: theme.space.cardPadding,
        gap: theme.space[3],
        borderRadius: theme.radius.card,
        backgroundColor: theme.colors.warningSoft,
        borderWidth: theme.layout.hairline,
        borderColor: theme.colors.warning,
      }}
    >
      <View style={[styles.row, { gap: theme.space[3] }]} accessible accessibilityRole="header" accessibilityLabel={`${t('materials.missedTitle')}, ${subtitle}`}>
        <Icon name="calendar-x" color="warningOn" />
        <View style={[styles.text, { gap: theme.space[1] }]}>
          <Text variant="body" weight={800} color="warningOn">
            {t('materials.missedTitle')}
          </Text>
          <Text variant="bodySmall" color="text">
            {subtitle}
          </Text>
        </View>
      </View>
      <View style={{ gap: theme.space[2] }}>
        {missed.lessons.map((lesson, i) => (
          <Pressable
            key={`${i}-${lesson}`}
            testID={`${testID}.lesson.${i}`}
            onPress={() => onOpen(i)}
            accessibilityRole="button"
            accessibilityLabel={lesson}
            accessibilityHint={t('materials.missedLessonHint')}
            style={({ pressed }) => [
              styles.row,
              {
                gap: theme.space[2],
                minHeight: theme.layout.minTouch,
                paddingHorizontal: theme.space[3],
                borderRadius: theme.radius.input,
                backgroundColor: theme.colors.surface,
              },
              pressFeedback(pressed),
            ]}
          >
            <Text variant="bodySmall" weight={700} style={styles.text} numberOfLines={2}>
              {isoParts(lesson)}
            </Text>
            <Icon name="chevron-right" size={theme.layout.iconButtonIcon} color="textMuted" />
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  text: { flex: 1, minWidth: 0 },
});
