// Home cards for the student/parent home (#04): one Card (C33) per spec `cards[]` item.
// Prototype (S home @1710): an icon tile, a bold title and a muted line; the agenda line turns warning
// when a day is not signed. Each card opens its module (a drawer key). Values come from the API as they
// are: nothing is counted or computed here.
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { StudentHomeCard } from '../../../api/types/home';
import { Card } from '../../../components/primitives/Card';
import { Icon } from '../../../components/primitives/Icon';
import type { IconName } from '../../../components/primitives/Icon/iconMap';
import { Text } from '../../../components/primitives/Text';
import { useLanguage } from '../../../i18n/I18nProvider';
import { useTheme, type ColorToken } from '../../../theme';
import { formatDay } from '../../../utils/dates';
import { formatNumber } from '../../../utils/format';

export interface HomeCardModel {
  key: StudentHomeCard['type'];
  icon: IconName;
  title: string;
  body?: string;
  bodyColor?: ColorToken;
  /** Drawer key it opens. */
  target: string;
}

/** Maps one API card to what the screen shows. Returns null for cards with nothing to say. */
export function useHomeCardModel(): (card: StudentHomeCard) => HomeCardModel | null {
  const { t } = useTranslation();
  const { language } = useLanguage();
  return card => {
    switch (card.type) {
      case 'newMaterials':
        return card.count > 0
          ? {
              key: card.type,
              icon: 'book-open',
              title: t('home.cards.newMaterials', { count: card.count }),
              body: t('home.cards.newMaterialsBody'),
              target: 'materials',
            }
          : null;
      case 'agenda':
        return {
          key: card.type,
          icon: 'clipboard-list',
          title: t('home.cards.agenda', { count: card.homeworkToDo }),
          body: card.lastUnsigned
            ? t('home.cards.agendaUnsigned', { date: formatDay(card.lastUnsigned, language, 'medium') })
            : t('home.cards.agendaAllSigned'),
          bodyColor: card.lastUnsigned ? 'warningOn' : 'successOn',
          target: 'agenda',
        };
      case 'attendance':
        return {
          key: card.type,
          icon: 'calendar-days',
          title: t('home.cards.attendance', { rate: formatNumber(card.rate, language) }),
          body: t('home.cards.attendanceBody', { late: card.late, excused: card.excused }),
          target: 'attendance',
        };
      case 'positiveNote':
        return {
          key: card.type,
          icon: 'star',
          title: t('home.cards.positiveNote', { by: card.by }),
          body: card.text,
          target: 'conduct',
        };
      default:
        return null;
    }
  };
}

export interface HomeInfoCardProps {
  model: HomeCardModel;
  onOpen: (target: string) => void;
  testID?: string;
}

export function HomeInfoCard({ model, onOpen, testID }: HomeInfoCardProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const id = testID ?? `home.card.${model.key}`;
  return (
    <Card
      testID={id}
      onPress={() => onOpen(model.target)}
      accessibilityLabel={[model.title, model.body].filter(Boolean).join(', ')}
      accessibilityHint={t('home.cards.open', { title: model.title })}
    >
      <View style={[styles.row, { gap: theme.space[3] }]}>
        <View
          style={[
            styles.icon,
            {
              width: theme.layout.listIcon,
              height: theme.layout.listIcon,
              borderRadius: theme.radius.input,
              backgroundColor: theme.colors.accentSoft,
            },
          ]}
        >
          <Icon name={model.icon} size={theme.layout.iconButtonIcon} color="accent" />
        </View>
        <View style={styles.grow}>
          <Text variant="body" weight={700}>
            {model.title}
          </Text>
          {model.body ? (
            <Text variant="bodySmall" color={model.bodyColor ?? 'textMuted'} testID={`${id}.body`} numberOfLines={3}>
              {model.body}
            </Text>
          ) : null}
        </View>
        <Icon name="chevron-right" size={theme.layout.iconButtonIcon} color="textMuted" />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  icon: { alignItems: 'center', justifyContent: 'center' },
  grow: { flex: 1 },
});
