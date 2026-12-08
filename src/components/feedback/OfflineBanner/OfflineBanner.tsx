// Blueprint C50 OfflineBanner. Under the header on any screen while the phone is offline.
// States: offline (cached data stays on screen, with its time) → back online (green, hides after 2 s)
// → hidden. Announced politely to screen readers. Connectivity: `useNetworkStatus` (NetInfo, plus the
// mock `offline` scenario).
import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useNetworkStatus } from '../../../hooks/useNetworkStatus';
import { useLanguage } from '../../../i18n/I18nProvider';
import { isoLTR } from '../../../i18n/isoLTR';
import { useTheme } from '../../../theme';
import { formatTime, type DateInput } from '../../../utils/dates';
import { Icon } from '../../primitives/Icon';
import { Text } from '../../primitives/Text';

export interface OfflineBannerProps {
  /** When the data on screen was fetched (`query.dataUpdatedAt`). 0 / undefined = unknown. */
  lastSyncedAt?: DateInput | number;
  testID?: string;
}

export type OfflineBannerState = 'offline' | 'backOnline' | 'hidden';

/** offline → backOnline (for `motion.backOnlineHold`) → hidden. */
export function useOfflineBannerState(isOnline: boolean, holdMs: number): OfflineBannerState {
  const [state, setState] = useState<OfflineBannerState>(isOnline ? 'hidden' : 'offline');
  const wasOffline = useRef(!isOnline);
  useEffect(() => {
    if (!isOnline) {
      wasOffline.current = true;
      setState('offline');
      return;
    }
    if (!wasOffline.current) {
      return;
    }
    wasOffline.current = false;
    setState('backOnline');
    const id = setTimeout(() => setState('hidden'), holdMs);
    return () => clearTimeout(id);
  }, [isOnline, holdMs]);
  return state;
}

export function OfflineBanner({ lastSyncedAt, testID = 'offlineBanner' }: OfflineBannerProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { isOnline } = useNetworkStatus();
  const state = useOfflineBannerState(isOnline, theme.motion.backOnlineHold);
  if (state === 'hidden') {
    return null;
  }
  const offline = state === 'offline';
  const synced = typeof lastSyncedAt === 'number' ? (lastSyncedAt > 0 ? new Date(lastSyncedAt) : undefined) : lastSyncedAt;
  const label = offline
    ? synced
      ? t('states.offlineSince', { time: language === 'ar' ? isoLTR(formatTime(synced)) : formatTime(synced) })
      : t('states.offline')
    : t('states.backOnline');
  return (
    <View
      testID={offline ? testID : `${testID}.backOnline`}
      accessible
      accessibilityLabel={label}
      accessibilityLiveRegion="polite"
      style={[
        styles.row,
        {
          gap: theme.space[2],
          paddingVertical: theme.space[2],
          paddingHorizontal: theme.space[3],
          marginHorizontal: theme.space.screenPadding,
          marginTop: theme.space[2],
          borderRadius: theme.radius.input,
          backgroundColor: theme.colors[offline ? 'warningSoft' : 'successSoft'],
        },
      ]}
    >
      <Icon name={offline ? 'wifi-off' : 'wifi'} size={theme.layout.iconButtonIcon} color={offline ? 'warningOn' : 'successOn'} />
      <Text variant="bodySmall" weight={700} color={offline ? 'warningOn' : 'successOn'} align="center" style={styles.text}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  // Icon + text centred as a group; long text wraps and stays centred.
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  text: { flexShrink: 1 },
});
