// Lesson detail (P34, student). Route `materials.lesson`, param `{ lesson }` (the lesson card from #27 "By lesson").
// The lesson's materials come from the materials list; when and where from the timetable (the period of that day),
// the topic and the homework given or due that day from the agenda. Each part waits for its own query and is left
// out when it has nothing: the materials are the part that is always there.
import React, { useCallback, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useNavigation, useRoute, type NavigationProp, type ParamListBase, type RouteProp } from '@react-navigation/native';
import type { AgendaHomework } from '../../../api/types/agenda';
import type { MaterialItem, MaterialLessonGroup } from '../../../api/types/materials';
import { Screen } from '../../../components/layout/Screen';
import { Card } from '../../../components/primitives/Card';
import { StatusBadge } from '../../../components/primitives/StatusBadge';
import { SubjectAvatar } from '../../../components/primitives/SubjectAvatar';
import { Text } from '../../../components/primitives/Text';
import { useStudentScope } from '../../../hooks/useStudentScope';
import { useLanguage } from '../../../i18n/I18nProvider';
import { useTheme } from '../../../theme';
import { formatDay, formatTimeRange, weekOf } from '../../../utils/dates';
import { subjectCodeFor } from '../../../utils/subjectCodes';
import { useAgendaWeek } from '../../agenda/api';
import { useTimetableWeek } from '../../timetable/api';
import { useMarkViewed } from '../api';
import { LinkSheet } from '../components/LinkSheet';
import { MaterialRowItem } from '../components/MaterialRowItem';
import { openViewer, toViewerItem, type ViewerItem } from '../viewerRoute';

export const LESSON_DETAIL_ROUTE = 'materials.lesson';

export interface LessonDetailParams {
  lesson: MaterialLessonGroup;
}

export function LessonDetailScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const { language } = useLanguage();
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const route = useRoute<RouteProp<{ lesson: LessonDetailParams }, 'lesson'>>();
  const lesson = route.params?.lesson;
  const { studentId } = useStudentScope();
  const markViewed = useMarkViewed();
  const [linkItem, setLinkItem] = useState<MaterialItem | null>(null);

  const timetable = useTimetableWeek(studentId, lesson ? weekOf(lesson.date).start : '');
  const agenda = useAgendaWeek(studentId, lesson?.date ?? '');
  const slot = useMemo(() => {
    const day = timetable.data?.days.find(d => d.date === lesson?.date);
    return day?.periods.find(p => p.type === 'period' && lesson?.period != null && p.period === lesson.period);
  }, [timetable.data, lesson]);
  const day = agenda.data?.days.find(d => d.date === lesson?.date);
  const period = lesson?.lessonId ? day?.periods.find(p => p.lessonId === lesson.lessonId) : undefined;
  const given = (day?.homeworkGiven ?? []) as AgendaHomework[];
  const due = (day?.homeworkDue ?? []) as AgendaHomework[];

  const viewerList = useMemo(
    () =>
      (lesson?.items ?? [])
        .map(m => toViewerItem(m, [lesson?.subject, lesson ? formatDay(lesson.date, language, 'medium') : ''].filter(Boolean).join(' · ')))
        .filter((v): v is ViewerItem => !!v),
    [lesson, language],
  );
  const open = useCallback(
    (m: MaterialItem) => {
      if (m.kind === 'link') {
        setLinkItem(m);
        return;
      }
      openViewer(navigation, 'materials', viewerList, Math.max(0, viewerList.findIndex(v => v.materialId === m.materialId)));
    },
    [navigation, viewerList],
  );

  if (!lesson) {
    return null;
  }
  const when = slot && slot.type === 'period' ? [formatTimeRange(`${lesson.date}T${slot.start}`, `${lesson.date}T${slot.end}`, language), slot.room].filter(Boolean).join(' · ') : undefined;
  const teacher = slot && slot.type === 'period' ? slot.teacher : lesson.teacher;
  const topic = period?.topic && period.topic !== lesson.lesson ? period.topic : undefined;
  const hw = (list: AgendaHomework[], label: string, id: string) =>
    list.length > 0 ? (
      <View style={{ gap: theme.space[1] }} testID={`lessonDetail.${id}`}>
        <Text variant="caption" weight={700} color="textMuted">
          {label}
        </Text>
        {list.map(h => (
          <Text key={h.homeworkId} variant="bodySmall" weight={700}>
            {h.title}
          </Text>
        ))}
      </View>
    ) : null;

  return (
    <>
      <Screen
        testID="lessonDetail"
        header={{ title: lesson.subject, subtitle: formatDay(lesson.date, language, 'medium'), leading: 'back' }}
      >
        <View style={{ gap: theme.space[4] }}>
          <Card testID="lessonDetail.summary">
            <View style={{ gap: theme.space[3] }}>
              <View style={[styles.row, { gap: theme.space[3] }]}>
                <SubjectAvatar code={subjectCodeFor(lesson.subject)} size={40} />
                <View style={[styles.text, { gap: theme.space[1] }]}>
                  {lesson.period != null ? (
                    <Text variant="caption" weight={700} color="textMuted">
                      {t('materials.period', { period: lesson.period })}
                    </Text>
                  ) : null}
                  <Text variant="body" weight={800} accessibilityRole="header">
                    {lesson.lesson ?? lesson.subject}
                  </Text>
                </View>
                {lesson.absent ? <StatusBadge label={t('materials.absent')} tone="danger" size="S" testID="lessonDetail.absent" /> : null}
              </View>
              {teacher ? (
                <Text variant="bodySmall" color="textMuted" testID="lessonDetail.teacher">
                  {teacher}
                </Text>
              ) : null}
              {when ? (
                <Text variant="bodySmall" color="textMuted" testID="lessonDetail.when">
                  {when}
                </Text>
              ) : null}
              {topic ? (
                <Text variant="bodySmall" testID="lessonDetail.topic">
                  {topic}
                </Text>
              ) : null}
            </View>
          </Card>
          {given.length > 0 || due.length > 0 ? (
            <Card testID="lessonDetail.homework">
              <View style={{ gap: theme.space[3] }}>
                {hw(given, t('lessonDetail.homeworkGiven'), 'given')}
                {hw(due, t('lessonDetail.homeworkDue'), 'due')}
              </View>
            </Card>
          ) : null}
          <View style={{ gap: theme.space[2] }}>
            <Text variant="caption" weight={700} color="textMuted" accessibilityRole="header">
              {t('lessonDetail.materials')}
            </Text>
            {lesson.items.length === 0 ? (
              <Text variant="bodySmall" color="textMuted" testID="lessonDetail.noMaterials">
                {t('lessonDetail.noMaterials')}
              </Text>
            ) : (
              <Card testID="lessonDetail.materials">
                {lesson.items.map(m => (
                  <MaterialRowItem key={m.materialId} material={m} onOpen={() => open(m)} testID={`lessonDetail.item.${m.materialId}`} />
                ))}
              </Card>
            )}
          </View>
        </View>
      </Screen>
      <LinkSheet item={linkItem} onClose={() => setLinkItem(null)} onOpened={m => markViewed(m.materialId)} />
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  text: { flex: 1, minWidth: 0 },
});
