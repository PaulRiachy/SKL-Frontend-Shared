// Blueprint C51 Toast. Short confirmations: saved, sent, signed, copied.
// One at a time (a new toast replaces the current one), 4 s by default, above the bottom safe area,
// announced to screen readers. Variants: success · error · info, with an optional action (Undo, Retry).
//
//   const toast = useToast();
//   toast.show({ message: t('homework.submitted'), tone: 'success' });
//
// ToastProvider sits in AppRoot (and the Storybook decorator); useToast throws outside it.
// While a toast is up, `useToastInset()` is the height it covers above the bottom safe area: `Screen` adds it to
// its bottom padding, so the last rows and a sticky footer stay reachable (C22). Opening the drawer hides the toast.
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useTheme, type ColorToken } from '../../../theme';
import { Icon, type IconName } from '../../primitives/Icon';
import { Text } from '../../primitives/Text';

export type ToastTone = 'success' | 'error' | 'info';

export interface ToastAction {
  label: string;
  onPress: () => void;
}

export interface ToastOptions {
  message: string;
  tone?: ToastTone;
  action?: ToastAction;
  /** ms. Default `motion.toast` (4 s). */
  duration?: number;
}

export interface ToastContextValue {
  show: (options: ToastOptions) => void;
  hide: () => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);
const ToastInsetContext = createContext(0);

/** Height the visible toast covers above the bottom safe area; 0 without a toast (or a provider). */
export function useToastInset(): number {
  return useContext(ToastInsetContext);
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used inside <ToastProvider>');
  }
  return ctx;
}

const toneStyle: Record<ToastTone, { icon: IconName; color: ColorToken }> = {
  success: { icon: 'circle-check', color: 'inverseSuccess' },
  error: { icon: 'circle-alert', color: 'inverseDanger' },
  info: { icon: 'info', color: 'inverseInfo' },
};

interface ActiveToast extends ToastOptions {
  id: number;
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const theme = useTheme();
  const [toast, setToast] = useState<ActiveToast | null>(null);
  const [height, setHeight] = useState(0);
  const nextId = useRef(0);

  const hide = useCallback(() => setToast(null), []);
  const show = useCallback((options: ToastOptions) => {
    nextId.current += 1;
    setToast({ ...options, id: nextId.current });
    AccessibilityInfo.announceForAccessibility(options.message);
  }, []);

  const defaultDuration = theme.motion.toast;
  useEffect(() => {
    if (!toast) {
      return;
    }
    const id = setTimeout(() => setToast(current => (current?.id === toast.id ? null : current)), toast.duration ?? defaultDuration);
    return () => clearTimeout(id);
  }, [toast, defaultDuration]);

  const value = useMemo(() => ({ show, hide }), [show, hide]);
  const inset = toast && height > 0 ? height + theme.space[4] : 0;
  return (
    <ToastContext.Provider value={value}>
      <View style={styles.root}>
        <ToastInsetContext.Provider value={inset}>{children}</ToastInsetContext.Provider>
        {toast ? <ToastView key={toast.id} toast={toast} onHide={hide} onHeight={setHeight} /> : null}
      </View>
    </ToastContext.Provider>
  );
}

function ToastView({ toast, onHide, onHeight }: { toast: ActiveToast; onHide: () => void; onHeight: (height: number) => void }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const tone = toneStyle[toast.tone ?? 'info'];
  return (
    <Animated.View
      testID="toast"
      onLayout={e => onHeight(e.nativeEvent.layout.height)}
      entering={FadeInDown.duration(theme.motion.press)}
      exiting={FadeOutDown.duration(theme.motion.press)}
      pointerEvents="box-none"
      style={[
        styles.anchor,
        {
          bottom: insets.bottom + theme.space[4],
          start: theme.space.screenPadding,
          end: theme.space.screenPadding,
        },
      ]}
    >
      <View
        accessibilityLiveRegion="polite"
        style={[
          styles.toast,
          {
            gap: theme.space[3],
            paddingVertical: theme.space[2],
            paddingStart: theme.space[4],
            paddingEnd: theme.space[1],
            minHeight: theme.layout.listRowMinHeight,
            borderRadius: theme.radius.input,
            backgroundColor: theme.colors.text,
          },
          theme.elevation.sheet,
        ]}
      >
        <Icon name={tone.icon} color={tone.color} />
        <Text testID="toast.message" variant="bodySmall" weight={700} color="surface" style={styles.flex}>
          {toast.message}
        </Text>
        {toast.action ? (
          <Pressable
            testID="toast.action"
            accessibilityRole="button"
            accessibilityLabel={toast.action.label}
            onPress={() => {
              toast.action?.onPress();
              onHide();
            }}
            style={({ pressed }) => [
              styles.center,
              { minHeight: theme.layout.minTouch, paddingHorizontal: theme.space[2], opacity: pressed ? theme.layout.pressedOpacity : 1 },
            ]}
          >
            <Text variant="bodySmall" weight={800} color="surface" style={styles.underline}>
              {toast.action.label}
            </Text>
          </Pressable>
        ) : null}
        <Pressable
          testID="toast.dismiss"
          accessibilityRole="button"
          accessibilityLabel={t('common.dismiss')}
          onPress={onHide}
          style={({ pressed }) => [
            styles.center,
            { minWidth: theme.layout.minTouch, minHeight: theme.layout.minTouch, opacity: pressed ? theme.layout.pressedOpacity : 1 },
          ]}
        >
          <Icon name="x" size={theme.layout.iconButtonIcon} color="surface" />
        </Pressable>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  anchor: { position: 'absolute' },
  toast: { flexDirection: 'row', alignItems: 'center' },
  center: { alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
  // The action sits on the inverse fill: surface colour (accent fails contrast in dark mode), underlined.
  underline: { textDecorationLine: 'underline' },
});
