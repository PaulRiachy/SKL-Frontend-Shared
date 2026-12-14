// #12 Homework (spec-screens #12, prototype S `homework` @1776 + hwCard @2041, gallery shot-s-homework).
// The whole term in one request (spec #30); everything below filters on the phone:
// - four stat tiles To do · Missing · Submitted · Marked (the server's counts; Missing red above 0),
// - chips All · To do · Missing · Submitted · Returned (default All, no counts, as the prototype),
// - sections in a fixed order: Missing (red, "Overdue — hand it in as soon as possible"), To do (sorted by
//   due date), Submitted ("Waiting to be marked"), Returned ("Marked by your teachers"). With All an empty
//   section is hidden; a single chip with nothing in it shows "Nothing here".
// A card opens the homework sheet (#13). The `homeworkId` route param (Agenda, Home, push) opens it directly.
// Parents get the active child's, read only, with "Message teacher" in the sheet (C24). The prototype's header search
// button has no behaviour there and is left out until search is specified (ADR-022).
import React, { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useNavigation, useRoute, type NavigationProp, type ParamListBase, type RouteProp } from '@react-navigation/native';
import type { HomeworkStatus, StudentHomeworkItem, StudentHomeworkList } from '../../../api/types/homework';
import { SectionHeader } from '../../../components/data-display/SectionHeader';
import { StatTiles } from '../../../components/data-display/StatTiles';
import { HomeworkCard } from '../../../components/domain/HomeworkCard';
import { Screen } from '../../../components/layout/Screen';
import { Card } from '../../../components/primitives/Card';
import { FilterChips } from '../../../components/primitives/FilterChips';
import { Text } from '../../../components/primitives/Text';
import { useNow } from '../../../hooks/useNow';
import { useCopyContext, useRole } from '../../../hooks/useRole';
import { useStudentScope, withChildName } from '../../../hooks/useStudentScope';
import { useDrawerKeys } from '../../../navigation/drawerKeys';
import { openDrawerKey } from '../../../navigation/openDrawerKey';
import { useTheme } from '../../../theme';
import { beirutDay } from '../../../utils/dates';
import { useStudentHomework } from '../api';
import { kindForContentType, openViewer } from '../../materials/viewerRoute';
import { HomeworkSheet } from '../components/HomeworkSheet';

type HomeworkParams = { homework: { homeworkId?: string } | undefined };
export type HomeworkFilter = 'all' | HomeworkStatus;

/** Prototype section order. */
export const SECTION_ORDER: HomeworkStatus[] = ['missing', 'todo', 'submitted', 'marked'];
const FILTERS: HomeworkFilter[] = ['all', 'todo', 'missing', 'submitted', 'marked'];

/** Items of one status; To do sorted by due date (the others keep the server's order). */
export function sectionItems(items: StudentHomeworkItem[], status: HomeworkStatus): StudentHomeworkItem[] {
  const out = items.filter(i => i.status === status);
  return status === 'todo' ? [...out].sort((a, b) => a.dueAt.localeCompare(b.dueAt)) : out;
}

export function HomeworkScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const role = useRole();
  const knownKeys = useDrawerKeys();
  const route = useRoute<RouteProp<HomeworkParams, 'homework'>>();
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const today = beirutDay(useNow());
  const scope = useStudentScope();
  const { studentId } = scope;
  const copy = useCopyContext();
  const homework = useStudentHomework(studentId);
  const [filter, setFilter] = useState<HomeworkFilter>('all');
  const [open, setOpen] = useState<string | null>(null);

  // Opened from Agenda / Home / a push with a homework: open its sheet (again when the param changes).
  const asked = route.params?.homeworkId;
  useEffect(() => {
    if (asked) {
      setOpen(asked);
    }
  }, [asked]);

  const close = () => {
    setOpen(null);
    // Clear the param so the same homework can be opened again from Agenda.
    if (asked) {
      navigation.setParams({ homeworkId: undefined });
    }
  };

  const chips = useMemo(() => FILTERS.map(key => ({ key, label: t(`homework.chips.${key}`) })), [t]);

  return (
    <>
      <Screen
        testID="homework"
        header={{ title: t('homework.title'), subtitle: withChildName(scope) }}
        query={homework}
        isEmpty={(d: StudentHomeworkList) => d.items.length === 0}
        empty={{ icon: 'notebook-pen', title: t('homework.emptyTitle'), message: t('homework.emptyBody', copy), testID: 'homework.empty' }}
        skeleton={{ variant: 'card', count: 4 }}
      >
        {(data: StudentHomeworkList) => {
          const shown = filter === 'all' ? SECTION_ORDER : [filter];
          const sections = shown.map(status => ({ status, items: sectionItems(data.items, status) }));
          const visible = filter === 'all' ? sections.filter(s => s.items.length > 0) : sections;
          return (
            <View style={{ gap: theme.space[4] }}>
              <StatTiles
                compact
                testID="homework.stats"
                items={[
                  { key: 'todo', value: data.counts.todo, label: t('common.homework.todo') },
                  {
                    key: 'missing',
                    value: data.counts.missing,
                    label: t('common.homework.missing'),
                    ...(data.counts.missing > 0 ? { tone: 'danger' as const } : {}),
                  },
                  { key: 'submitted', value: data.counts.submitted, label: t('common.homework.submitted') },
                  { key: 'marked', value: data.counts.marked, label: t('common.homework.marked') },
                ]}
              />
              <View style={{ marginHorizontal: -theme.space.screenPadding }}>
                <FilterChips
                  options={chips}
                  value={filter}
                  onChange={setFilter}
                  accessibilityLabel={t('homework.filterLabel')}
                  testID="homework.chips"
                />
              </View>
              {visible.map(({ status, items }) => (
                <View key={status} style={{ gap: theme.space[3] }} testID={`homework.section.${status}`}>
                  <SectionHeader
                    title={t(`homework.section.${status}`)}
                    count={items.length}
                    tone={status === 'missing' ? 'danger' : 'default'}
                    hint={t(`homework.section.${status}Hint`, copy)}
                    testID={`homework.section.${status}.header`}
                  />
                  {items.length === 0 ? (
                    <Card testID="homework.nothingHere">
                      <Text variant="body" color="textMuted" align="center">
                        {t('homework.nothingHere')}
                      </Text>
                    </Card>
                  ) : (
                    items.map(item => (
                      <HomeworkCard
                        key={item.homeworkId}
                        homework={item}
                        today={today}
                        onPress={() => setOpen(item.homeworkId)}
                        testID={`homework.card.${item.homeworkId}`}
                      />
                    ))
                  )}
                </View>
              ))}
            </View>
          );
        }}
      </Screen>
      <HomeworkSheet
        homeworkId={open}
        studentId={studentId}
        today={today}
        readOnly={role !== 'student'}
        onMessageTeacher={
          role === 'parent' && knownKeys.has('messages')
            ? teacherUserId => {
                close();
                openDrawerKey(navigation, 'messages', { teacherUserId });
              }
            : undefined
        }
        onClose={close}
        onOpenFile={(files, index) => {
          close();
          openViewer(
            navigation,
            'homework',
            files.map(f => ({ fileId: f.fileId, title: f.name, kind: kindForContentType(f.contentType) })),
            index,
          );
        }}
      />
    </>
  );
}
