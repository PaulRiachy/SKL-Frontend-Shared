// "Recent activity" on the parent Home (#04, prototype P `home` @2580): the server's `recentActivity[]`, in the
// order sent, with how long ago. Each row opens its module (a drawer key).
import React from 'react';
import { useTranslation } from 'react-i18next';
import type { RecentActivityItem } from '../../../api/types/home';
import { ListGroup } from '../../../components/data-display/ListGroup';
import { formatAgo } from '../../../components/domain/NotificationRow/NotificationRow';
import type { IconName } from '../../../components/primitives/Icon';
import { useLanguage } from '../../../i18n/I18nProvider';
import { TintedIcon, type IconTint } from './TintedIcon';

interface RowStyle {
  icon: IconName;
  tint: IconTint;
  /** Drawer key it opens. */
  target: string;
}

const ROWS: Record<RecentActivityItem['type'], RowStyle> = {
  checkIn: { icon: 'check', tint: 'success', target: 'attendance' },
  grade: { icon: 'chart-column', tint: 'accent', target: 'grades' },
  homework: { icon: 'book', tint: 'accent', target: 'homework' },
  agendaSigned: { icon: 'signature', tint: 'success', target: 'agenda' },
  conduct: { icon: 'star', tint: 'info', target: 'conduct' },
  payment: { icon: 'wallet', tint: 'success', target: 'fees' },
};

/** A type from a newer server still shows, without a link. */
const FALLBACK: RowStyle = { icon: 'info', tint: 'info', target: '' };

export interface RecentActivityListProps {
  items: RecentActivityItem[];
  now: Date;
  canOpen: (key: string) => boolean;
  onOpen: (key: string) => void;
  testID?: string;
}

export function RecentActivityList({ items, now, canOpen, onOpen, testID = 'home.recent' }: RecentActivityListProps) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  return (
    <ListGroup
      testID={testID}
      rows={items.map((item, i) => {
        const style = ROWS[item.type] ?? FALLBACK;
        const opens = canOpen(style.target);
        return {
          key: `${item.type}-${item.at}-${i}`,
          testID: `${testID}.${i}`,
          title: item.title,
          subtitle: formatAgo(item.at, now, t, language),
          leading: <TintedIcon icon={style.icon} tint={style.tint} />,
          chevron: opens,
          onPress: opens ? () => onOpen(style.target) : undefined,
        };
      })}
    />
  );
}
