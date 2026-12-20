// "Needs attention" on the teacher Home (#04, prototype T `needsAttention` @2304): server rows in order, titles
// as sent. Tint by type (missing log = danger, signatures and comments = warning, marking = accent); each row
// opens its module (a drawer key), a placeholder until that card lands.
import React from 'react';
import type { NeedsAttentionItem, NeedsAttentionType } from '../../../api/types/home';
import { ListGroup } from '../../../components/data-display/ListGroup';
import type { IconName } from '../../../components/primitives/Icon';
import { useLanguage } from '../../../i18n/I18nProvider';
import { isoParts, isoRanges } from '../../../i18n/isoLTR';
import { TintedIcon, type IconTint } from './TintedIcon';

const ROWS: Record<NeedsAttentionType, { icon: IconName; tint: IconTint; target: string }> = {
  lessonLogMissing: { icon: 'notebook-text', tint: 'danger', target: 'lessonLog' },
  agendaUnsigned: { icon: 'notebook-tabs', tint: 'warning', target: 'agenda' },
  reportCardsPending: { icon: 'file-text', tint: 'warning', target: 'reportCards' },
  toGrade: { icon: 'book', tint: 'accent', target: 'homeworkReview' },
};

const FALLBACK = { icon: 'info' as IconName, tint: 'info' as IconTint, target: '' };

export interface NeedsAttentionListProps {
  items: NeedsAttentionItem[];
  canOpen: (key: string) => boolean;
  /** Opens a drawer key with the row's class. */
  onOpen: (key: string, classId: string | null) => void;
  testID?: string;
}

export function NeedsAttentionList({ items, canOpen, onOpen, testID = 'home.attention' }: NeedsAttentionListProps) {
  const { language } = useLanguage();
  return (
    <ListGroup
      testID={testID}
      rows={items.map((item, i) => {
        const style = ROWS[item.type] ?? FALLBACK;
        const opens = canOpen(style.target);
        return {
          key: `${item.type}-${i}`,
          testID: items.findIndex(o => o.type === item.type) === i ? `${testID}.${item.type}` : `${testID}.${item.type}.${i}`,
          title: language === 'ar' ? isoParts(isoRanges(item.title), true) : item.title,
          leading: <TintedIcon icon={style.icon} tint={style.tint} />,
          chevron: opens,
          onPress: opens ? () => onOpen(style.target, item.classId) : undefined,
        };
      })}
    />
  );
}
