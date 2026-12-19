// Blueprint C55 ConductNoteCard. Conduct notes (student #20, parent #20, teacher #70).
// Prototype `.note` @218 / S `conduct` @1887: a card with a coloured bar on the start side (positive green,
// concern amber, warning/detention red), a tinted icon box, the category with a type tag, the note text,
// "Ms. Salameh · Wed 11 Nov" and a neutral "Parent notified" tag. Notes are not tappable (no detail in the
// prototype). Parents see "To acknowledge" / "Acknowledged" / "Reply sent" and, with onAcknowledge / onReply,
// the actions (C25).
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { ConductNote, ConductNoteType } from '../../../api/types/conduct';
import { useLargeText } from '../../../hooks/useLargeText';
import { useCopyContext } from '../../../hooks/useRole';
import { useLanguage } from '../../../i18n/I18nProvider';
import { useTheme } from '../../../theme';
import { formatDay } from '../../../utils/dates';
import { Button } from '../../primitives/Button';
import { Icon } from '../../primitives/Icon';
import type { IconName } from '../../primitives/Icon/iconMap';
import { StatusBadge, toneColors, type StatusTone } from '../../primitives/StatusBadge';
import { Text } from '../../primitives/Text';

const TYPE_STYLE: Record<ConductNoteType, { tone: StatusTone; icon: IconName; bar: 'success' | 'warning' | 'danger' }> = {
  positive: { tone: 'success', icon: 'star', bar: 'success' },
  concern: { tone: 'warning', icon: 'circle-alert', bar: 'warning' },
  warning: { tone: 'danger', icon: 'triangle-alert', bar: 'danger' },
  detention: { tone: 'danger', icon: 'triangle-alert', bar: 'danger' },
};

/** The backend sends categories in lower case ("behaviour"); show them as a title. */
export function categoryLabel(category: string): string {
  return category.charAt(0).toUpperCase() + category.slice(1);
}

export interface ConductNoteCardProps {
  note: ConductNote;
  /** Parents only: acknowledge a concern, warning or detention (spec #90). */
  onAcknowledge?: (note: ConductNote) => void;
  /** Parents only: reply to the teacher who wrote it (spec #91; teachers only, not the office). */
  onReply?: (note: ConductNote) => void;
  /** The acknowledgement is being sent. */
  acknowledging?: boolean;
  testID?: string;
}

export function ConductNoteCard({ note, onAcknowledge, onReply, acknowledging = false, testID }: ConductNoteCardProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const copy = useCopyContext();
  const { language } = useLanguage();
  const large = useLargeText();
  const style = TYPE_STYLE[note.type];
  const colors = toneColors[style.tone];
  const id = testID ?? `conductNote.${note.id}`;
  const typeLabel = t(`conduct.type.${note.type}`);
  const byLine = t('conduct.byOn', { by: note.by.name, date: formatDay(note.date, language, 'medium') });
  const canAcknowledge = !!onAcknowledge && note.type !== 'positive' && !note.acknowledged;
  const canReply = !!onReply && note.type !== 'positive' && note.by.role === 'teacher' && !note.replySent;
  // `acknowledged` is null for students. With the action on the card, the button says it already.
  const toAcknowledge = note.acknowledged === false && note.type !== 'positive' && !canAcknowledge;
  const summary = [
    categoryLabel(note.category),
    typeLabel,
    note.text,
    byLine,
    note.parentNotified ? t('conduct.parentNotified', copy) : undefined,
    note.acknowledged ? t('conduct.acknowledged') : toAcknowledge ? t('conduct.toAcknowledge') : undefined,
    note.replySent ? t('conduct.replySent') : undefined,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <View
      testID={id}
      style={[
        styles.card,
        {
          padding: theme.space.cardPadding,
          gap: theme.space[3],
          borderRadius: theme.radius.card,
          backgroundColor: theme.colors.surface,
          borderStartWidth: theme.layout.statusBar,
          borderStartColor: theme.colors[style.bar],
        },
        theme.elevation.card,
      ]}
    >
      <View accessible accessibilityLabel={summary} style={[styles.row, { gap: theme.space[3] }]}>
        <View
          style={[
            styles.center,
            { width: theme.layout.avatar[40], height: theme.layout.avatar[40], borderRadius: theme.radius.input, backgroundColor: theme.colors[colors.bg] },
          ]}
        >
          <Icon name={style.icon} color={colors.fg} />
        </View>
        <View style={[styles.fill, { gap: theme.space[1] }]}>
          <View style={[large ? styles.stacked : styles.head, { gap: large ? theme.space[1] : theme.space[2] }]}>
            <Text variant="body" weight={800} style={large ? null : styles.fill}>
              {categoryLabel(note.category)}
            </Text>
            <StatusBadge label={typeLabel} tone={style.tone} size="S" testID={`${id}.type`} />
          </View>
          <Text variant="bodySmall">{note.text}</Text>
          <View style={[styles.wrap, { gap: theme.space[2], marginTop: theme.space[1] }]}>
            <Text variant="caption" color="textMuted">
              {byLine}
            </Text>
            {note.parentNotified ? (
              <StatusBadge label={t('conduct.parentNotified', copy)} tone="neutral" size="S" testID={`${id}.notified`} />
            ) : null}
            {note.acknowledged ? (
              <StatusBadge label={t('conduct.acknowledged')} tone="success" size="S" testID={`${id}.acknowledged`} />
            ) : toAcknowledge ? (
              <StatusBadge label={t('conduct.toAcknowledge')} tone="warning" size="S" testID={`${id}.toAcknowledge`} />
            ) : null}
            {note.replySent ? <StatusBadge label={t('conduct.replySent')} tone="info" size="S" testID={`${id}.replySent`} /> : null}
          </View>
        </View>
      </View>
      {canAcknowledge || canReply ? (
        // Reply at the start, Acknowledge at the end, half the row each, also when one is missing. Stacked at large text.
        <View style={[large ? null : styles.actions, { gap: theme.space[2] }]}>
          {canReply ? (
            <View style={large ? null : styles.fill}>
              <Button
                variant="outline"
                size="S"
                icon="message-square-text"
                label={t('conduct.reply')}
                onPress={() => onReply?.(note)}
                accessibilityLabel={t('conduct.replyTo', { name: note.by.name })}
                testID={`${id}.reply`}
              />
            </View>
          ) : large ? null : (
            <View style={styles.fill} />
          )}
          {canAcknowledge ? (
            <View style={large ? null : styles.fill}>
              <Button
                size="S"
                icon="check"
                label={t('conduct.acknowledge')}
                loading={acknowledging}
                onPress={() => onAcknowledge?.(note)}
                accessibilityLabel={t('conduct.acknowledgeNote', { category: categoryLabel(note.category) })}
                testID={`${id}.acknowledge`}
              />
            </View>
          ) : large ? null : (
            <View style={styles.fill} />
          )}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { alignSelf: 'stretch' },
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  head: { flexDirection: 'row', alignItems: 'center' },
  stacked: { alignItems: 'flex-start' },
  actions: { flexDirection: 'row' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' },
  fill: { flex: 1, minWidth: 0 },
  center: { alignItems: 'center', justifyContent: 'center' },
});
