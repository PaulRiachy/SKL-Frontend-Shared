// Blueprint C16 SignaturePad. Sign the agenda (#23). Permission slips take no drawing (ADR-034).
// Prototype `.sigpad` @1734: a white sheet (both modes) with a base line and "Draw your signature" until there is
// ink, dark-blue pen, "Sign with your finger or a stylus" and Clear under it.
// - The pan takes the touch at the first movement, so drawing neither scrolls nor drags the sheet around it.
// - `onChange(hasInk)` tells the form if there is a signature; a dot alone is not one.
// - The PNG is made on demand: `ref.toFile()` (services/signatureImage). The same drawing gives the same file, so a
//   retry doesn't upload it twice. The blueprint's `onChange(pngFile)` would write a file after every stroke.
// - The ink keeps its place in RTL: touch and drawing both count from the physical left.
import React, { useCallback, useImperativeHandle, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Svg, { Path, Rect } from 'react-native-svg';
import type { LocalFile } from '../../../api/files';
import { exportSignature, type SvgExporter } from '../../../services/signatureImage';
import { useTheme } from '../../../theme';
import { Button } from '../../primitives/Button';
import { Icon } from '../../primitives/Icon';
import { Text } from '../../primitives/Text';
import { strokePath, type PenPoint } from './path';

export interface SignaturePadHandle {
  /** The signature as a PNG in the cache folder. Rejects when the export fails. */
  toFile: () => Promise<LocalFile>;
  clear: () => void;
}

export interface SignaturePadProps {
  ref?: React.Ref<SignaturePadHandle>;
  onChange?: (hasInk: boolean) => void;
  onClear?: () => void;
  /** Default `layout.signaturePad.height`. */
  height?: number;
  disabled?: boolean;
  testID?: string;
}

export function SignaturePad({ ref, onChange, onClear, height, disabled = false, testID = 'signaturePad' }: SignaturePadProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const size = theme.layout.signaturePad;
  const svg = useRef<React.ComponentRef<typeof Svg>>(null);
  const points = useRef<PenPoint[]>([]);
  const file = useRef<LocalFile | null>(null);
  const [strokes, setStrokes] = useState<string[]>([]);
  const [current, setCurrent] = useState('');
  const [hasInk, setHasInk] = useState(false);
  const opacity = disabled ? theme.layout.disabledOpacity : undefined;
  const started = strokes.length > 0 || current !== '';

  const lift = () => {
    const drawn = points.current;
    points.current = [];
    if (drawn.length === 0) {
      return;
    }
    const d = strokePath(drawn);
    setStrokes(prev => [...prev, d]);
    setCurrent('');
    if (drawn.length > 1 && !hasInk) {
      setHasInk(true);
      onChange?.(true);
    }
  };

  const pan = usePanGesture({
    testID: `${testID}.pan`,
    runOnJS: true,
    enabled: !disabled,
    minDistance: 0,
    maxPointers: 1,
    shouldCancelWhenOutside: false,
    onBegin: e => {
      file.current = null;
      points.current = [{ x: e.x, y: e.y }];
      setCurrent(strokePath(points.current));
    },
    onUpdate: e => {
      points.current.push({ x: e.x, y: e.y });
      setCurrent(strokePath(points.current));
    },
    onFinalize: lift,
  });

  const clear = useCallback(() => {
    points.current = [];
    file.current = null;
    setStrokes([]);
    setCurrent('');
    setHasInk(false);
    onChange?.(false);
    onClear?.();
  }, [onChange, onClear]);

  useImperativeHandle(
    ref,
    () => ({
      clear,
      toFile: async () => {
        if (!file.current) {
          file.current = await exportSignature(svg.current as unknown as SvgExporter | null);
        }
        return file.current;
      },
    }),
    [clear],
  );

  return (
    <View style={{ gap: theme.space[2] }}>
      <GestureDetector gesture={pan}>
        <View
          testID={testID}
          collapsable={false}
          accessible
          accessibilityRole="image"
          accessibilityLabel={t(hasInk ? 'signature.drawn' : 'signature.empty')}
          accessibilityHint={t('signature.how')}
          accessibilityState={{ disabled }}
          style={[
            styles.pad,
            {
              height: height ?? size.height,
              borderRadius: theme.radius.card,
              borderWidth: theme.layout.focusBorder,
              borderColor: hasInk ? theme.colors.accent : theme.colors.border,
              backgroundColor: theme.colors.paper,
              opacity,
            },
          ]}
        >
          <Svg ref={svg} width="100%" height="100%">
            {/* Part of the picture: white behind the ink, in dark mode too. */}
            <Rect width="100%" height="100%" fill={theme.colors.paper} />
            {[...strokes, current].filter(Boolean).map((d, i) => (
              <Path
                key={i}
                d={d}
                fill="none"
                stroke={theme.colors.signatureInk}
                strokeWidth={size.pen}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ))}
          </Svg>
          {/* Not part of the picture. */}
          <View
            pointerEvents="none"
            style={[
              styles.baseline,
              { opacity: size.baselineOpacity, bottom: size.baseline, start: theme.space[4], end: theme.space[4], borderTopWidth: theme.layout.hairline, borderColor: theme.colors.signatureInk },
            ]}
          />
          {started ? null : (
            <View pointerEvents="none" style={[styles.hint, { gap: theme.space[2], paddingHorizontal: theme.space[4] }]} testID={`${testID}.hint`}>
              <Icon name="signature" color="signatureInk" />
              <Text variant="body" color="signatureInk" style={styles.hintText}>
                {t('signature.draw')}
              </Text>
            </View>
          )}
        </View>
      </GestureDetector>
      <View style={[styles.row, { gap: theme.space[3] }]}>
        <Text variant="caption" color="textMuted" style={styles.grow}>
          {t('signature.how')}
        </Text>
        <Button
          variant="secondary"
          fullWidth={false}
          label={t('signature.clear')}
          accessibilityLabel={t('signature.clearA11y')}
          disabled={disabled || !started}
          onPress={clear}
          testID={`${testID}.clear`}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  pad: { overflow: 'hidden' },
  baseline: { position: 'absolute' },
  // Wraps beside the icon at a large font size.
  hintText: { flexShrink: 1, textAlign: 'center' },
  hint: { ...StyleSheet.absoluteFill, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center' },
  grow: { flex: 1 },
});
