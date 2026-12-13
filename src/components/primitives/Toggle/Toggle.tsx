// Blueprint C18 Toggle. Settings (notification switches, Face ID), inside a SettingsRow.
// Optimistic: flips at once; if `onChange` returns a promise that rejects, it flips back and calls
// `onError` (the settings screen shows the Toast, C11/C34). Light haptic on toggle (§2.5).
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, withTiming } from 'react-native-reanimated';
import { useTheme } from '../../../theme';
import { haptics } from '../../../utils/haptics';

export interface ToggleProps {
  value: boolean;
  /** Return the save promise to get the optimistic flip-back on failure. */
  onChange: (next: boolean) => void | Promise<unknown>;
  disabled?: boolean;
  onError?: (error: unknown) => void;
  /** The setting's name: a Toggle has no visible label of its own. */
  accessibilityLabel: string;
  /** Why it is off limits, or what it does (the row's muted line). */
  accessibilityHint?: string;
  testID?: string;
}

function isPromise(x: unknown): x is Promise<unknown> {
  return !!x && typeof (x as Promise<unknown>).then === 'function';
}

export function Toggle({ value, onChange, disabled = false, onError, accessibilityLabel, accessibilityHint, testID }: ToggleProps) {
  const theme = useTheme();
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(value);
  const [saving, setSaving] = useState(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  // The parent's value wins once it changes (e.g. the query refetched).
  useEffect(() => setShown(value), [value]);

  const { width, height, thumb, inset } = theme.layout.toggle;
  const border = theme.layout.hairline;
  const offset = shown ? width - thumb - inset - border : inset - border;
  const thumbStyle = useAnimatedStyle(
    () => ({ start: reduced ? offset : withTiming(offset, { duration: theme.motion.press }) }),
    [offset, reduced],
  );

  const press = () => {
    const next = !shown;
    setShown(next);
    haptics.light();
    const result = onChange(next);
    if (!isPromise(result)) {
      return;
    }
    setSaving(true);
    result.then(
      () => mounted.current && setSaving(false),
      (error: unknown) => {
        if (!mounted.current) {
          return;
        }
        setShown(!next);
        setSaving(false);
        haptics.error();
        onError?.(error);
      },
    );
  };

  const inactive = disabled || saving;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="switch"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ checked: shown, disabled, busy: saving }}
      disabled={inactive}
      onPress={press}
      hitSlop={(theme.layout.minTouch - height) / 2}
      style={[
        styles.track,
        {
          width,
          height,
          borderRadius: theme.radius.pill,
          backgroundColor: shown ? theme.colors.accent : theme.colors.border,
          // Constant border width so the thumb's offsets don't shift between states.
          borderWidth: theme.layout.hairline,
          borderColor: shown ? theme.colors.accent : theme.colors.textMuted,
          opacity: disabled ? theme.layout.disabledOpacity : saving ? theme.layout.pressedOpacity : 1,
        },
      ]}
    >
      <Animated.View
        testID={testID ? `${testID}.thumb` : undefined}
        style={[
          styles.thumb,
          {
            width: thumb,
            height: thumb,
            borderRadius: theme.radius.pill,
            backgroundColor: theme.isDark ? theme.colors.text : theme.colors.surface,
          },
          theme.elevation.card,
          thumbStyle,
        ]}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  track: { justifyContent: 'center' },
  thumb: { position: 'absolute' },
});
