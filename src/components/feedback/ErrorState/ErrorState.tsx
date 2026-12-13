// Blueprint C48 ErrorState. When a request fails and there is nothing cached to show.
// Variants: full screen (icon, title, text, Try again, Help & support, error reference) · compact
// (one row with Retry, for a section or above cached content).
// Copy comes from the AppError through `errorStateCopy` (api/errors.ts): raw codes never show as the
// title; the traceId shows as the reference for 5xx only.
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { errorStateCopy, type ErrorStateCopy } from '../../../api/errors';
import { useLanguage } from '../../../i18n/I18nProvider';
import { isoLTR } from '../../../i18n/isoLTR';
import { useTheme } from '../../../theme';
import { Button } from '../../primitives/Button';
import { Icon, type IconName } from '../../primitives/Icon';
import { Text } from '../../primitives/Text';

export interface ErrorStateProps {
  /** The failure (usually `query.error`). Gives the title, message and reference. */
  error?: unknown;
  /** Overrides for screens with their own wording. */
  title?: string;
  message?: string;
  onRetry?: () => void;
  /** Retry in flight: the button shows its spinner. */
  retrying?: boolean;
  compact?: boolean;
  /** Full variant only: opens Help & support. */
  onHelp?: () => void;
  testID?: string;
}

const iconFor: Record<ErrorStateCopy['kind'], IconName> = {
  offline: 'wifi-off',
  forbidden: 'shield-alert',
  server: 'server-crash',
  generic: 'circle-alert',
};

export function ErrorState({ error, title, message, onRetry, retrying = false, compact = false, onHelp, testID }: ErrorStateProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { language } = useLanguage();
  const copy = errorStateCopy(error);
  const heading = title ?? t(copy.titleKey);
  const body = message ?? t(copy.messageKey);
  const id = (part: string) => (testID ? `${testID}.${part}` : undefined);

  if (compact) {
    return (
      <View
        testID={testID}
        accessibilityLiveRegion="polite"
        style={[
          styles.compact,
          {
            gap: theme.space[3],
            padding: theme.space[3],
            borderRadius: theme.radius.input,
            backgroundColor: theme.colors.dangerSoft,
          },
        ]}
      >
        <Icon name={iconFor[copy.kind]} color="dangerOn" />
        <Text variant="bodySmall" color="text" style={styles.flex} accessibilityRole="alert">
          {heading}
        </Text>
        {onRetry ? (
          <Pressable
            testID={id('retry')}
            accessibilityRole="button"
            accessibilityLabel={t('common.retry')}
            accessibilityState={{ busy: retrying, disabled: retrying }}
            disabled={retrying}
            onPress={onRetry}
            hitSlop={theme.space[2]}
            style={({ pressed }) => ({
              minHeight: theme.layout.minTouch,
              justifyContent: 'center',
              opacity: pressed || retrying ? theme.layout.pressedOpacity : 1,
            })}
          >
            <Text variant="bodySmall" weight={800} color="dangerOn">
              {t('common.retry')}
            </Text>
          </Pressable>
        ) : null}
      </View>
    );
  }

  return (
    <View testID={testID} accessibilityLiveRegion="polite" style={[styles.full, { gap: theme.space[3], padding: theme.space[6] }]}>
      <View
        style={[
          styles.circle,
          {
            width: theme.layout.stateCircle,
            height: theme.layout.stateCircle,
            borderRadius: theme.radius.pill,
            backgroundColor: theme.colors.dangerSoft,
          },
        ]}
      >
        <Icon name={iconFor[copy.kind]} size={theme.layout.stateGlyph} color="dangerOn" />
      </View>
      <Text variant="title2" align="center" accessibilityRole="header" testID={id('title')}>
        {heading}
      </Text>
      <Text variant="body" color="textMuted" align="center">
        {body}
      </Text>
      <View style={[styles.actions, { gap: theme.space[2], marginTop: theme.space[2] }]}>
        {onRetry ? <Button label={t('common.retry')} loading={retrying} onPress={onRetry} testID={id('retry')} /> : null}
        {onHelp ? (
          <Button variant="secondary" label={t('common.helpSupport')} icon="circle-help" onPress={onHelp} testID={id('help')} />
        ) : null}
      </View>
      {copy.reference ? (
        <Text variant="caption" color="textMuted" align="center" selectable testID={id('reference')}>
          {t('common.reference', { traceId: language === 'ar' ? isoLTR(copy.reference) : copy.reference })}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  full: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  compact: { flexDirection: 'row', alignItems: 'center' },
  circle: { alignItems: 'center', justifyContent: 'center' },
  actions: { alignSelf: 'stretch' },
  flex: { flex: 1 },
});
