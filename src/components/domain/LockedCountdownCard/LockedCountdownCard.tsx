// Blueprint C46 LockedCountdownCard. Report cards (#16), the current term before release; prototype @1847:
// a padlock box, "1st term report card", "Released Fri 11 Dec", the days left (big accent number over "days")
// and a progress bar towards the release. Decision (blueprint): no "Preview (demo)" button in v1; "Notify me"
// is a local notification (the screen schedules it). Released state: no countdown, an open-lock icon line.
// Progress = 1 − daysLeft / RELEASE_LEAD_DAYS (the prototype's 60-day lead; ADR-023) unless given.
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../../../i18n/I18nProvider';
import { useTheme } from '../../../theme';
import { formatDay } from '../../../utils/dates';
import { formatNumber } from '../../../utils/format';
import { Button } from '../../primitives/Button';
import { Icon } from '../../primitives/Icon';
import { ProgressBar } from '../../primitives/ProgressBar';
import { Text } from '../../primitives/Text';

export const RELEASE_LEAD_DAYS = 60;

export interface LockedCountdownCardProps {
  title: string;
  /** School date 'YYYY-MM-DD'. Missing: the school has not set one (no countdown, no reminder). */
  releaseDate?: string | null;
  /** Whole days from today to the release (computed by the screen). */
  daysLeft?: number;
  /** 0–1; default from daysLeft. */
  progress?: number;
  /** false = released (no countdown, no button). */
  locked?: boolean;
  onNotify?: () => void;
  /** The reminder is set: the button reads "Reminder set" and is disabled. */
  notifySet?: boolean;
  testID?: string;
}

export function LockedCountdownCard({
  title,
  releaseDate,
  daysLeft,
  progress,
  locked = true,
  onNotify,
  notifySet = false,
  testID = 'lockedCard',
}: LockedCountdownCardProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { language } = useLanguage();
  const hasDate = !!releaseDate;
  const days = Math.max(0, daysLeft ?? 0);
  const pct = progress ?? 1 - Math.min(days, RELEASE_LEAD_DAYS) / RELEASE_LEAD_DAYS;
  const date = releaseDate ? formatDay(releaseDate, language, 'medium') : '';
  const sub = !hasDate ? t('reportCards.releaseDateTbd') : locked ? t('reportCards.releasedOn', { date }) : t('reportCards.releasedState', { date });

  return (
    <View
      testID={testID}
      style={{
        gap: theme.space[3],
        padding: theme.space.cardPadding,
        borderRadius: theme.radius.card,
        backgroundColor: theme.colors.surface,
        borderWidth: theme.layout.hairline,
        borderColor: theme.colors.border,
      }}
    >
      <View
        accessible
        accessibilityLabel={[title, sub, locked && hasDate ? t('reportCards.daysLeft', { count: days }) : undefined].filter(Boolean).join(', ')}
        style={[styles.row, { gap: theme.space[3] }]}
      >
        <View
          style={[
            styles.lock,
            { width: theme.layout.lockBox, height: theme.layout.lockBox, borderRadius: theme.radius.input, backgroundColor: theme.colors.accentSoft },
          ]}
        >
          <Icon name="lock" color="accent" />
        </View>
        <View style={[styles.main, { gap: theme.space[1] }]}>
          <Text variant="body" weight={800}>
            {title}
          </Text>
          <Text variant="bodySmall" color="textMuted">
            {sub}
          </Text>
        </View>
        {locked && hasDate ? (
          <View style={styles.count}>
            <Text variant="display" color="accent" testID={`${testID}.days`}>
              {formatNumber(days, language)}
            </Text>
            <Text variant="caption" color="textMuted" weight={600}>
              {t('reportCards.daysUnit', { count: days })}
            </Text>
          </View>
        ) : null}
      </View>
      {locked && hasDate ? (
        <>
          <ProgressBar value={pct} />
          {onNotify ? (
            <Button
              label={notifySet ? t('reportCards.notifySet') : t('reportCards.notifyMe')}
              icon={notifySet ? 'check' : 'bell-ring'}
              variant="secondary"
              disabled={notifySet}
              onPress={onNotify}
              fullWidth
              testID={`${testID}.notify`}
              accessibilityHint={t('reportCards.notifyHint', { date })}
            />
          ) : null}
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  lock: { alignItems: 'center', justifyContent: 'center' },
  main: { flex: 1 },
  count: { alignItems: 'center' },
});
