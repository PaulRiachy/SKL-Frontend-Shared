// "For Omar" on the parent Home (#04, prototype P `forYou` @3023): what needs the parent's attention for the
// active child. One row per `forChild[]` item, in the server's order; titles, details and counts as sent.
// Icon and tint depend on the type; each row opens its module (a drawer key).
import React from 'react';
import { useTranslation } from 'react-i18next';
import type { ForChildItem, ForChildType } from '../../../api/types/home';
import { ListGroup } from '../../../components/data-display/ListGroup';
import type { IconName } from '../../../components/primitives/Icon';
import type { StatusTone } from '../../../components/primitives/StatusBadge';
import { useLanguage } from '../../../i18n/I18nProvider';
import { isoParts, isoRanges } from '../../../i18n/isoLTR';
import { daysBetween } from '../../../utils/dates';
import { formatNumber } from '../../../utils/format';
import { TintedIcon, type IconTint } from './TintedIcon';

interface RowStyle {
  icon: IconName;
  tint: IconTint;
  badge: StatusTone;
  /** Drawer key it opens. */
  target: string;
}

const ROWS: Record<ForChildType, RowStyle> = {
  nextExam: { icon: 'clipboard-list', tint: 'danger', badge: 'danger', target: 'examTimetable' },
  agendaUnsigned: { icon: 'notebook-tabs', tint: 'warning', badge: 'warning', target: 'agenda' },
  classMaterials: { icon: 'book-open', tint: 'accent', badge: 'info', target: 'materials' },
  missingHomework: { icon: 'book', tint: 'danger', badge: 'danger', target: 'homework' },
  permissionSlip: { icon: 'file-signature', tint: 'warning', badge: 'warning', target: 'slips' },
  // Booked or still to book: the API doesn't say which, so one neutral tint.
  meeting: { icon: 'users', tint: 'accent', badge: 'info', target: 'meetings' },
  unreadNotifications: { icon: 'bell', tint: 'accent', badge: 'info', target: 'notifications' },
};

/** A type from a newer server still shows, without a link. */
const FALLBACK: RowStyle = { icon: 'info', tint: 'info', badge: 'info', target: '' };

export interface ForChildListProps {
  items: ForChildItem[];
  /** School date (Beirut), for "in 10 d" on the next exam. */
  today: string;
  canOpen: (key: string) => boolean;
  onOpen: (key: string) => void;
  testID?: string;
}

export function ForChildList({ items, today, canOpen, onOpen, testID = 'home.forChild' }: ForChildListProps) {
  const { t } = useTranslation();
  const { language } = useLanguage();

  const countdown = (item: ForChildItem): string | undefined => {
    if (item.type !== 'nextExam' || !item.date) {
      return undefined;
    }
    const days = daysBetween(today, item.date);
    if (days < 0) {
      return undefined;
    }
    return days === 0 ? t('exams.todayAway') : t('exams.inDays', { count: days });
  };

  const subtitle = (item: ForChildItem): string | undefined => {
    const text = [item.detail, countdown(item)].filter(Boolean).join(' · ');
    return (language === 'ar' ? isoParts(isoRanges(text), true) : text) || undefined;
  };

  return (
    <ListGroup
      testID={testID}
      rows={items.map((item, i) => {
        const style = ROWS[item.type] ?? FALLBACK;
        const opens = canOpen(style.target);
        return {
          key: `${item.type}-${i}`,
          // The first of a type keeps the plain id (Detox); a repeat gets its position.
          testID: items.findIndex(o => o.type === item.type) === i ? `${testID}.${item.type}` : `${testID}.${item.type}.${i}`,
          title: item.title,
          subtitle: subtitle(item),
          leading: <TintedIcon icon={style.icon} tint={style.tint} />,
          badge: item.count ? { label: formatNumber(item.count, language), tone: style.badge } : undefined,
          chevron: opens,
          onPress: opens ? () => onOpen(style.target) : undefined,
        };
      })}
    />
  );
}
