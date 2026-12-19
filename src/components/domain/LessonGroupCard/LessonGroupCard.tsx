// Blueprint C58 LessonGroupCard. Class materials #27 by lesson; prototype `lessonCard` (.mles).
// - Header: SubjectAvatar, "Mathematics · P2" (+ "Absent" badge), the lesson title, the teacher, "n new" on the
//   end side (hidden when all seen).
// - Then the lesson's MaterialRows (`renderItem`), separated by hairlines.
// - `highlighted`: the card the agenda or the missed-class card jumped to (accent border, prototype `.flash`).
// Labels come from the server as-is (ADR-020).
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { MaterialItem, MaterialLessonGroup } from '../../../api/types/materials';
import { useLargeText } from '../../../hooks/useLargeText';
import { useTheme } from '../../../theme';
import { subjectCodeFor } from '../../../utils/subjectCodes';
import { StatusBadge } from '../../primitives/StatusBadge';
import { SubjectAvatar } from '../../primitives/SubjectAvatar';
import { Text } from '../../primitives/Text';

export interface LessonGroupCardProps {
  lesson: MaterialLessonGroup;
  renderItem: (item: MaterialItem, index: number) => React.ReactNode;
  highlighted?: boolean;
  /** Opens the lesson detail (P34). Without it the header is plain text. */
  onOpen?: (lesson: MaterialLessonGroup) => void;
  testID?: string;
}

function Shell({ highlighted, children, testID }: { highlighted?: boolean; children: React.ReactNode; testID?: string }) {
  const theme = useTheme();
  return (
    <View
      testID={testID}
      style={[
        {
          padding: theme.space.cardPadding,
          gap: theme.space[2],
          borderRadius: theme.radius.card,
          backgroundColor: theme.colors.surface,
        },
        highlighted ? { borderWidth: theme.layout.focusBorder, borderColor: theme.colors.accent } : theme.elevation.card,
      ]}
    >
      {children}
    </View>
  );
}

function Rows({ items, renderItem }: { items: MaterialItem[]; renderItem: LessonGroupCardProps['renderItem'] }) {
  const theme = useTheme();
  return (
    <View>
      {items.map((item, i) => (
        <View
          key={item.materialId}
          style={i > 0 ? { borderTopWidth: theme.layout.hairline, borderTopColor: theme.colors.border } : undefined}
        >
          {renderItem(item, i)}
        </View>
      ))}
    </View>
  );
}

export function LessonGroupCard({ lesson, renderItem, highlighted, onOpen, testID = 'lessonGroupCard' }: LessonGroupCardProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const large = useLargeText();
  const newCount = lesson.items.filter(i => i.isNew).length;
  const kicker = lesson.period != null ? `${lesson.subject} · ${t('materials.period', { period: lesson.period })}` : lesson.subject;
  const label = [kicker, lesson.absent ? t('materials.absent') : undefined, lesson.lesson, lesson.teacher, newCount ? t('materials.newCount', { count: newCount }) : undefined]
    .filter(Boolean)
    .join(', ');
  const fresh = newCount > 0 ? <StatusBadge label={t('materials.newCount', { count: newCount })} tone="danger" size="S" testID={`${testID}.new`} /> : null;
  return (
    <Shell highlighted={highlighted} testID={testID}>
      <Pressable
        style={[styles.row, { gap: theme.space[3] }]}
        accessible
        accessibilityRole={onOpen ? 'button' : 'header'}
        accessibilityLabel={label}
        accessibilityHint={onOpen ? t('materials.openLessonHint') : undefined}
        disabled={!onOpen}
        onPress={() => onOpen?.(lesson)}
        testID={`${testID}.open`}
      >
        <SubjectAvatar code={subjectCodeFor(lesson.subject)} size={40} />
        <View style={[styles.text, { gap: theme.space[1] }]}>
          <View style={[styles.row, styles.wrap, { gap: theme.space[2] }]}>
            <Text variant="caption" weight={700} color="textMuted">
              {kicker}
            </Text>
            {lesson.absent ? <StatusBadge label={t('materials.absent')} tone="danger" size="S" testID={`${testID}.absent`} /> : null}
          </View>
          {lesson.lesson ? (
            <Text variant="body" weight={800}>
              {lesson.lesson}
            </Text>
          ) : null}
          {lesson.teacher ? (
            <Text variant="bodySmall" color="textMuted">
              {lesson.teacher}
            </Text>
          ) : null}
          {large && fresh ? <View style={styles.row}>{fresh}</View> : null}
        </View>
        {large ? null : fresh}
      </Pressable>
      <Rows items={lesson.items} renderItem={renderItem} />
    </Shell>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  wrap: { flexWrap: 'wrap' },
  text: { flex: 1, minWidth: 0 },
});
