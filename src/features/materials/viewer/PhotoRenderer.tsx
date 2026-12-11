// Board photo renderer (prototype `openBoard` @1453): pinch or the toolbar to zoom (1×–4×, step 0.5), drag to
// move when zoomed, double tap toggles 1× / 2×, Fit resets. The caption ("Ms. Khoury · Mathematics · Mon 16 Nov")
// sits under the photo. Gestures run on the JS thread (`runOnJS`): one image, no need for worklets.
import React, { useCallback, useRef, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { GestureDetector, useExclusiveGestures, usePanGesture, usePinchGesture, useSimultaneousGestures, useTapGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { Text } from '../../../components/primitives/Text';
import { useTheme } from '../../../theme';
import { ZoomToolbar } from './ZoomToolbar';

export const PHOTO_MIN_ZOOM = 1;
export const PHOTO_MAX_ZOOM = 4;
export const PHOTO_ZOOM_STEP = 0.5;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export interface PhotoRendererProps {
  uri: string;
  caption?: string;
  onError: () => void;
  onLoad?: () => void;
  testID?: string;
}

export function PhotoRenderer({ uri, caption, onError, onLoad, testID = 'viewer.photo' }: PhotoRendererProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const [zoom, setZoomState] = useState(1);
  const scale = useSharedValue(1);
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const start = useRef({ scale: 1, x: 0, y: 0 });
  const mark = () => {
    start.current = { scale: scale.value, x: tx.value, y: ty.value };
  };

  const setZoom = useCallback(
    (z: number) => {
      const next = clamp(z, PHOTO_MIN_ZOOM, PHOTO_MAX_ZOOM);
      scale.value = withTiming(next);
      if (next === 1) {
        tx.value = withTiming(0);
        ty.value = withTiming(0);
      }
      setZoomState(next);
    },
    [scale, tx, ty],
  );

  const pinch = usePinchGesture({
    runOnJS: true,
    onBegin: mark,
    onUpdate: e => {
      scale.value = clamp(start.current.scale * e.scale, PHOTO_MIN_ZOOM, PHOTO_MAX_ZOOM);
    },
    onDeactivate: () => setZoom(Math.round(scale.value / PHOTO_ZOOM_STEP) * PHOTO_ZOOM_STEP),
  });
  const pan = usePanGesture({
    runOnJS: true,
    onBegin: mark,
    onUpdate: e => {
      if (scale.value > 1) {
        tx.value = start.current.x + e.translationX;
        ty.value = start.current.y + e.translationY;
      }
    },
  });
  const doubleTap = useTapGesture({
    runOnJS: true,
    numberOfTaps: 2,
    onActivate: () => setZoom(zoom > 1 ? 1 : 2),
  });
  const gestures = useExclusiveGestures(doubleTap, useSimultaneousGestures(pinch, pan));

  const animated = useAnimatedStyle(() => ({
    transform: [{ translateX: tx.value }, { translateY: ty.value }, { scale: scale.value }],
  }));

  return (
    <View style={styles.fill} testID={testID}>
      <ZoomToolbar
        zoom={zoom}
        onZoomIn={() => setZoom(zoom + PHOTO_ZOOM_STEP)}
        onZoomOut={() => setZoom(zoom - PHOTO_ZOOM_STEP)}
        onFit={() => setZoom(1)}
        canZoomIn={zoom < PHOTO_MAX_ZOOM}
        canZoomOut={zoom > PHOTO_MIN_ZOOM}
        testID={`${testID}.toolbar`}
      />
      <GestureDetector gesture={gestures}>
        <View style={[styles.fill, styles.clip, { backgroundColor: theme.colors.bg }]}>
          <Animated.View style={[styles.fill, animated]}>
            <Image
              source={{ uri }}
              style={styles.fill}
              resizeMode="contain"
              onError={onError}
              onLoad={onLoad}
              accessible
              accessibilityRole="image"
              accessibilityLabel={caption ?? t('materials.kind.boardPhoto')}
              testID={`${testID}.image`}
            />
          </Animated.View>
        </View>
      </GestureDetector>
      {caption ? (
        <Text variant="caption" color="textMuted" align="center" style={{ padding: theme.space[3] }} testID={`${testID}.caption`}>
          {caption}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  clip: { overflow: 'hidden' },
});
