// #20 Conduct notes (spec-screens #20, prototype S `conduct` @1887, setConductFilter @2077).
// The term line, then an accent hero with the conduct grade ("Set by Ms. Khoury (homeroom)") and the term
// counts (Positive / Concerns / Warnings: the server's summary, detentions count as warnings). Chips filter
// the notes on the phone: All N · Positive · Concerns · Warnings (the prototype has no Warnings chip; the
// spec has the type, ADR-025). Notes are ConductNoteCards (not tappable). A footer says concerns are shared
// with parents (by role). Parents acknowledge a concern, warning or detention on its card, and reply to the teacher who
// wrote it (#21, C25).
import React, { useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { errorMessageKey, isAppError } from '../../../api/errors';
import type { ConductNote, ConductNotes } from '../../../api/types/conduct';
import { HeroCard } from '../../../components/data-display/HeroCard';
import { StatTiles } from '../../../components/data-display/StatTiles';
import { ConductNoteCard } from '../../../components/domain/ConductNoteCard';
import { Screen } from '../../../components/layout/Screen';
import { useToast } from '../../../components/overlays/Toast';
import { Card } from '../../../components/primitives/Card';
import { FilterChips, type FilterChipOption } from '../../../components/primitives/FilterChips';
import { Text } from '../../../components/primitives/Text';
import { useCopyContext, useRole } from '../../../hooks/useRole';
import { useStudentScope, withChildName } from '../../../hooks/useStudentScope';
import { useTheme } from '../../../theme';
import { haptics } from '../../../utils/haptics';
import { filterConductNotes, useAcknowledgeNote, useConductNotes, type ConductFilter } from '../api';
import { ReplyNoteSheet } from '../components/ReplyNoteSheet';

export function ConductScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const scope = useStudentScope();
  const { studentId } = scope;
  const copy = useCopyContext();
  const role = useRole();
  const conduct = useConductNotes(studentId);
  const [filter, setFilter] = useState<ConductFilter>('all');
  const toast = useToast();
  const acknowledge = useAcknowledgeNote();
  // Several notes can be on their way at once.
  const [sending, setSending] = useState<string[]>([]);
  const [replyingTo, setReplyingTo] = useState<ConductNote | null>(null);
  const asParent = role === 'parent';

  const onAcknowledge = (note: ConductNote) => {
    setSending(ids => [...ids, note.id]);
    acknowledge
      .mutateAsync(note.id)
      .then(() => {
        haptics.light();
        toast.show({ tone: 'success', message: t('conduct.answer.noted') });
      })
      .catch(e => {
        // 409: the other parent acknowledged it meanwhile; the list refetches and shows it done.
        if (isAppError(e) && e.status === 409) {
          toast.show({ tone: 'info', message: t('errors.ALREADY_ACKNOWLEDGED') });
          return;
        }
        haptics.error();
        toast.show({ tone: 'error', message: t(errorMessageKey(e)) });
      })
      .finally(() => setSending(ids => ids.filter(id => id !== note.id)));
  };

  return (
    <>
      <Screen
        testID="conduct"
        header={{ title: t('conduct.title'), subtitle: withChildName(scope, conduct.data?.term) }}
        query={conduct}
        isEmpty={(d: ConductNotes) => d.items.length === 0 && !d.grade}
        empty={{ icon: 'star', title: t('conduct.emptyTitle'), message: t('conduct.emptyBody', copy) }}
        skeleton={{ variant: 'card', count: 3 }}
      >
        {(d: ConductNotes) => {
          const chips: FilterChipOption<ConductFilter>[] = [
            { key: 'all', label: t('conduct.filter.all'), count: d.items.length },
            { key: 'positive', label: t('conduct.filter.positive') },
            { key: 'concern', label: t('conduct.filter.concern') },
            { key: 'warning', label: t('conduct.filter.warning') },
          ];
          const visible = filterConductNotes(d.items, filter);
          return (
            <View style={{ gap: theme.space[4] }}>
              <HeroCard
                testID="conduct.hero"
                eyebrow={t('conduct.gradeEyebrow')}
                title={d.grade}
                caption={d.gradeBy ? t('conduct.gradeBy', { by: d.gradeBy }) : undefined}
              />
              <StatTiles
                testID="conduct.summary"
                items={[
                  { key: 'positive', value: d.summary.positive, label: t('conduct.tile.positive'), tone: 'success' },
                  { key: 'concern', value: d.summary.concern, label: t('conduct.tile.concern'), ...(d.summary.concern > 0 ? { tone: 'warning' as const } : {}) },
                  { key: 'warning', value: d.summary.warning, label: t('conduct.tile.warning'), ...(d.summary.warning > 0 ? { tone: 'danger' as const } : {}) },
                ]}
              />
              {d.items.length > 0 ? (
                <View style={{ marginHorizontal: -theme.space.screenPadding }}>
                  <FilterChips
                    options={chips}
                    value={filter}
                    onChange={setFilter}
                    accessibilityLabel={t('conduct.filter.label')}
                    testID="conduct.chips"
                  />
                </View>
              ) : null}
              <View style={{ gap: theme.space[3] }} testID="conduct.list">
                {visible.length === 0 ? (
                  <Card testID="conduct.noMatch">
                    <Text variant="body" color="textMuted" align="center">
                      {d.items.length === 0 ? t('conduct.emptyTitle') : t('conduct.noMatch')}
                    </Text>
                  </Card>
                ) : (
                  visible.map(note => (
                    <ConductNoteCard
                      key={note.id}
                      note={note}
                      onAcknowledge={asParent ? onAcknowledge : undefined}
                      onReply={asParent ? setReplyingTo : undefined}
                      acknowledging={sending.includes(note.id)}
                      testID={`conduct.note.${note.id}`}
                    />
                  ))
                )}
              </View>
              <View testID="conduct.footer">
                <Text variant="caption" color="textMuted" align="center">
                  {t(role === 'parent' ? 'conduct.footerParent' : 'conduct.footer')}
                </Text>
                {d.gradeBy && role !== 'parent' ? (
                  <Text variant="caption" color="textMuted" align="center">
                    {t('conduct.footerTalk', { name: d.gradeBy })}
                  </Text>
                ) : null}
              </View>
            </View>
          );
        }}
      </Screen>
      {asParent ? <ReplyNoteSheet note={replyingTo} childName={scope.firstName ?? ''} onClose={() => setReplyingTo(null)} /> : null}
    </>
  );
}
