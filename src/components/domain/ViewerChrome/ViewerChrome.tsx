// Blueprint C60 ViewerChrome. Material viewer #28 (photo, PDF, slides, video); prototype `#viewer` (.vbar/.vfoot).
// - Header: Close, the title (server text, natural direction), "PDF · Page 1 / 3", Download (files only).
// - `toolbar`: the renderer's own row (zoom/fit/page, slide nav). Media controls are never mirrored (§2.6):
//   the video renderer lays its controls out LTR itself.
// - Body: the renderer. `state` shows loading, "link expired → refreshing" or an error over it.
// - Footer: Download (video: Save offline; "Saved offline" when done) + Next attachment ("Close" at the end).
// - Loading: nothing for 300 ms, then a spinner over the body (never a full-screen spinner; the bars stay).
import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useDelayedFlag } from '../../../hooks/useDelayedFlag';
import { useLargeText } from '../../../hooks/useLargeText';
import { useTheme } from '../../../theme';
import { Button } from '../../primitives/Button';
import { Icon } from '../../primitives/Icon';
import { IconButton } from '../../primitives/IconButton';
import { Text } from '../../primitives/Text';

export type ViewerState = 'ready' | 'loading' | 'refreshing' | 'error';
export type ViewerSaveState = 'idle' | 'downloading' | 'saved' | 'error';

export interface ViewerChromeProps {
  title: string;
  /** "PDF · Page 1 / 3", "Video · 04:50", "Board photo". */
  subtitle: string;
  onClose: () => void;
  /** Files only (absent for links). Shown in the header and as the footer's save button. */
  onSave?: () => void;
  save?: ViewerSaveState;
  /** Footer save label: "Download" (files) or "Save offline" (video, prototype vFoot). Default Save offline. */
  saveLabel?: string;
  /** Header download button (prototype hides it for video). Default true. */
  headerSave?: boolean;
  /** Absent = last attachment: the footer's primary button closes. */
  onNext?: () => void;
  state?: ViewerState;
  errorMessage?: string;
  onRetry?: () => void;
  toolbar?: React.ReactNode;
  children: React.ReactNode;
  testID?: string;
}

export function ViewerChrome({
  title,
  subtitle,
  onClose,
  onSave,
  save = 'idle',
  saveLabel,
  headerSave = true,
  onNext,
  state = 'ready',
  errorMessage,
  onRetry,
  toolbar,
  children,
  testID = 'viewer',
}: ViewerChromeProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const saved = save === 'saved';
  const large = useLargeText();
  const slow = useDelayedFlag(state === 'loading');
  const overlay = state !== 'ready' && (state !== 'loading' || slow);
  return (
    <View testID={testID} style={[styles.fill, { backgroundColor: theme.colors.bg, paddingTop: insets.top }]}>
      <View
        style={[
          styles.row,
          { gap: theme.space[2], paddingHorizontal: theme.space[2], paddingVertical: theme.space[2], backgroundColor: theme.colors.surface },
          theme.elevation.header,
        ]}
      >
        <IconButton icon="x" variant="plain" onPress={onClose} accessibilityLabel={t('viewer.close')} testID={`${testID}.close`} />
        <View style={[styles.text, { gap: theme.space[1] }]} accessible accessibilityRole="header" accessibilityLabel={`${title}, ${subtitle}`}>
          <Text variant="body" weight={800} numberOfLines={2} testID={`${testID}.title`}>
            {title}
          </Text>
          <Text variant="caption" color="textMuted" numberOfLines={2} testID={`${testID}.subtitle`}>
            {subtitle}
          </Text>
        </View>
        {onSave && headerSave && !saved ? (
          <IconButton
            icon="download"
            variant="plain"
            disabled={save === 'downloading'}
            onPress={onSave}
            accessibilityLabel={t('viewer.download')}
            testID={`${testID}.download`}
          />
        ) : null}
      </View>
      {toolbar ? (
        <View style={{ paddingHorizontal: theme.space[3], paddingVertical: theme.space[2], backgroundColor: theme.colors.surface }}>{toolbar}</View>
      ) : null}
      <View style={styles.fill}>
        {/* Covered by the overlay: screen readers must not reach the document under it. */}
        {/* collapsable={false}: otherwise the view is flattened and un-flattened with the overlay, which re-attaches
            (and reloads) the native PDF. */}
        <View collapsable={false} style={styles.fill} importantForAccessibility={overlay ? 'no-hide-descendants' : 'auto'} accessibilityElementsHidden={overlay}>
          {children}
        </View>
        {overlay ? (
          <View
            style={[StyleSheet.absoluteFill, styles.center, { gap: theme.space[3], padding: theme.space[6], backgroundColor: theme.colors.bg }]}
            accessibilityLiveRegion="polite"
            testID={`${testID}.${state}`}
          >
            {state === 'error' ? (
              <>
                <Icon name="circle-alert" color="dangerOn" />
                <Text variant="body" weight={700} align="center">
                  {errorMessage ?? t('viewer.cantOpen')}
                </Text>
                {onRetry ? <Button label={t('common.retry')} variant="secondary" onPress={onRetry} testID={`${testID}.retry`} /> : null}
              </>
            ) : (
              <>
                <ActivityIndicator color={theme.colors.accent} accessibilityLabel={t('common.loading')} />
                {state === 'refreshing' ? (
                  <Text variant="bodySmall" color="textMuted" align="center">
                    {t('viewer.refreshing')}
                  </Text>
                ) : null}
              </>
            )}
          </View>
        ) : null}
      </View>
      <View
        style={[
          large ? null : styles.row,
          {
            gap: theme.space[3],
            paddingHorizontal: theme.space.screenPadding,
            paddingTop: theme.space[3],
            paddingBottom: theme.space[3] + insets.bottom,
            backgroundColor: theme.colors.surface,
            borderTopWidth: theme.layout.hairline,
            borderTopColor: theme.colors.border,
          },
        ]}
      >
        {onSave ? (
          <View style={large ? null : styles.text}>
            <Button
              label={saved ? t('viewer.savedOffline') : (saveLabel ?? t('viewer.saveOffline'))}
              icon={saved ? 'check' : 'download'}
              variant="secondary"
              loading={save === 'downloading'}
              onPress={onSave}
              testID={`${testID}.save`}
            />
          </View>
        ) : null}
        <View style={large ? null : styles.text}>
          <Button
            label={onNext ? t('viewer.next') : t('viewer.close')}
            onPress={onNext ?? onClose}
            testID={`${testID}.next`}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  text: { flex: 1, minWidth: 0 },
  center: { alignItems: 'center', justifyContent: 'center' },
});
