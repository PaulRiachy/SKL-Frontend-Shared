// Video renderer (prototype `openVideo` @1602) on react-native-video. Controls are never mirrored (Blueprint
// §2.6): the bar is laid out LTR in every language. Play/Pause · Back 10 s · Forward 10 s · "00:00 / 12:30" ·
// speed (0.75 → 1 → 1.25 → 1.5 → 2) · CC (when the file has captions, spec #29 `captionsUrl`, on by default).
// A progress bar runs above the controls. The end screen: "End of lesson", Replay, Next attachment.
// `onFirstPlay` records the view (spec #80: "video: on play").
import React, { useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Video, { SelectedTrackType, TextTrackType, type VideoRef } from 'react-native-video';
import { useTranslation } from 'react-i18next';
import { Button } from '../../../components/primitives/Button';
import { Icon } from '../../../components/primitives/Icon';
import { IconButton } from '../../../components/primitives/IconButton';
import { Text } from '../../../components/primitives/Text';
import { isoLTR } from '../../../i18n/isoLTR';
import { useTheme } from '../../../theme';
import { formatDuration } from '../../../utils/format';

export const SPEEDS = [0.75, 1, 1.25, 1.5, 2] as const;
const SKIP_SEC = 10;

export interface VideoRendererProps {
  uri: string;
  captionsUrl?: string | null;
  durationSec?: number;
  onFirstPlay: () => void;
  onNext?: () => void;
  onError: () => void;
  onLoad?: () => void;
  testID?: string;
}

export function VideoRenderer({ uri, captionsUrl, durationSec, onFirstPlay, onNext, onError, onLoad, testID = 'viewer.video' }: VideoRendererProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const ref = useRef<VideoRef>(null);
  const [paused, setPaused] = useState(true);
  const [ended, setEnded] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(durationSec ?? 0);
  const [speed, setSpeed] = useState<number>(1);
  const [cc, setCc] = useState(true);
  const played = useRef(false);

  const play = () => {
    if (!played.current) {
      played.current = true;
      onFirstPlay();
    }
    if (ended) {
      ref.current?.seek(0);
      setEnded(false);
    }
    setPaused(false);
  };
  const skip = (delta: number) => {
    const next = Math.max(0, Math.min(duration || time + delta, time + delta));
    ref.current?.seek(next);
    setTime(next);
  };
  const nextSpeed = () => setSpeed(s => SPEEDS[(SPEEDS.indexOf(s as (typeof SPEEDS)[number]) + 1) % SPEEDS.length]);
  const progress = duration > 0 ? Math.min(1, time / duration) : 0;
  const clock = isoLTR(`${formatDuration(time)} / ${formatDuration(duration)}`);

  return (
    <View style={styles.fill} testID={testID}>
      {/* A bigger touch target for the Play button below, which is the one screen readers use. */}
      <Pressable
        style={styles.fill}
        onPress={() => (paused ? play() : setPaused(true))}
        accessible={false}
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
        testID={`${testID}.surface`}
      >
        <Video
          ref={ref}
          source={{
            uri,
            textTracks: captionsUrl
              ? [{ title: t('viewer.captions'), language: 'en', type: TextTrackType.VTT, uri: captionsUrl }]
              : undefined,
          }}
          style={[styles.fill, { backgroundColor: theme.colors.bg }]}
          resizeMode="contain"
          paused={paused}
          rate={speed}
          controls={false}
          selectedTextTrack={captionsUrl && cc ? { type: SelectedTrackType.INDEX, value: 0 } : { type: SelectedTrackType.DISABLED }}
          onLoad={e => {
            setDuration(e.duration);
            onLoad?.();
          }}
          onProgress={e => setTime(e.currentTime)}
          onEnd={() => {
            setPaused(true);
            setEnded(true);
          }}
          onError={onError}
          testID={`${testID}.player`}
        />
        {paused && !ended ? (
          <View style={[StyleSheet.absoluteFill, styles.center]} pointerEvents="none">
            <View style={[styles.center, { width: theme.layout.buttonHeight, height: theme.layout.buttonHeight, borderRadius: theme.radius.pill, backgroundColor: theme.colors.accent }]}>
              <Icon name="play" color="onAccent" />
            </View>
          </View>
        ) : null}
      </Pressable>
      {ended ? (
        <View style={[StyleSheet.absoluteFill, styles.center, { gap: theme.space[3], padding: theme.space[6], backgroundColor: theme.colors.bg }]} testID={`${testID}.end`}>
          <Icon name="circle-check" color="successOn" />
          <Text variant="body" weight={800}>
            {t('viewer.endOfLesson')}
          </Text>
          {/* A Button that is not full width aligns to the start of its column: a wrapper centres each one. */}
          <View style={styles.center}>
            <Button label={t('viewer.replay')} variant="secondary" fullWidth={false} onPress={play} testID={`${testID}.replay`} />
          </View>
          {onNext ? (
            <View style={styles.center}>
              <Button label={t('viewer.next')} fullWidth={false} onPress={onNext} testID={`${testID}.endNext`} />
            </View>
          ) : null}
        </View>
      ) : null}
      <View style={[styles.ltr, { backgroundColor: theme.colors.surface, paddingHorizontal: theme.space[2], paddingTop: theme.space[2] }]}>
        <View style={{ height: theme.layout.statusBar, borderRadius: theme.radius.pill, backgroundColor: theme.colors.border }} testID={`${testID}.progress`}>
          <View style={[styles.fullHeight, { width: `${progress * 100}%`, borderRadius: theme.radius.pill, backgroundColor: theme.colors.accent }]} />
        </View>
        <View style={[styles.row, styles.wrap, styles.ltr, { gap: theme.space[1] }]}>
          <IconButton
            icon={paused ? 'play' : 'pause'}
            variant="plain"
            onPress={() => (paused ? play() : setPaused(true))}
            accessibilityLabel={paused ? t('viewer.play') : t('viewer.pause')}
            testID={`${testID}.play`}
          />
          <IconButton icon="rotate-ccw" variant="plain" onPress={() => skip(-SKIP_SEC)} accessibilityLabel={t('viewer.back10')} testID={`${testID}.back10`} />
          <IconButton icon="rotate-cw" variant="plain" onPress={() => skip(SKIP_SEC)} accessibilityLabel={t('viewer.forward10')} testID={`${testID}.forward10`} />
          <Text variant="caption" weight={700} tabular testID={`${testID}.time`}>
            {clock}
          </Text>
          <View style={styles.fill} />
          <IconButton
            icon="clock"
            label={isoLTR(`${speed}×`)}
            variant="plain"
            onPress={nextSpeed}
            accessibilityLabel={t('viewer.speedValue', { value: speed })}
            testID={`${testID}.speed`}
          />
          {captionsUrl ? (
            <IconButton
              icon="captions"
              variant={cc ? 'outline' : 'plain'}
              selected={cc}
              onPress={() => setCc(v => !v)}
              accessibilityLabel={t('viewer.captions')}
              testID={`${testID}.cc`}
            />
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  wrap: { flexWrap: 'wrap' },
  center: { alignItems: 'center', justifyContent: 'center' },
  fullHeight: { height: '100%' },
  // Media controls keep their order in Arabic (Blueprint §2.6).
  ltr: { direction: 'ltr' },
});
