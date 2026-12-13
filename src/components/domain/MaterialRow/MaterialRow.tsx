// Blueprint C59 MaterialRow. Class materials #27 (lessons, revision, textbooks), library #29; prototype `matRow`.
// - Kind tile (board photo · PDF · slides · video · link), the title with a "new" dot, the meta line
//   ("Past paper · PDF · 3 pages · 520 KB", "Video · 04:50", "Link · crdp.org").
// - Videos not saved offline add "~18 MB · best on Wi-Fi".
// - "Saved offline" (check) under the meta line, or the download button at the end (progress while
//   downloading). Links get neither.
// - `hidden` (teacher, C35): the row is dimmed.
// Kind colours use status tokens (ADR-024: the prototype's raw hexes are not tokens).
// Titles come from the server as-is (ADR-020).
import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import type { MaterialItem, MaterialKind } from '../../../api/types/materials';
import { isoLTR } from '../../../i18n/isoLTR';
import { useLanguage } from '../../../i18n/I18nProvider';
import type { Language } from '../../../i18n/languages';
import { useTheme, type ColorToken } from '../../../theme';
import { formatBytes, formatDuration } from '../../../utils/format';
import { Icon } from '../../primitives/Icon';
import type { IconName } from '../../primitives/Icon/iconMap';
import { IconButton } from '../../primitives/IconButton';
import { Text } from '../../primitives/Text';
import { usePressFeedback } from '../../primitives/usePressFeedback';

export type MaterialDownloadState = 'idle' | 'downloading' | 'saved' | 'error';

export interface MaterialRowProps {
  material: MaterialItem;
  onOpen: () => void;
  /** Absent = no download button (links never have one). */
  onDownload?: () => void;
  download?: MaterialDownloadState;
  /** 0–1 while downloading. */
  progress?: number;
  /** Teacher view: hidden from students (C35). */
  hidden?: boolean;
  testID?: string;
}

export const KIND_VISUALS: Record<MaterialKind, { icon: IconName; fg: ColorToken; bg: ColorToken }> = {
  boardPhoto: { icon: 'image', fg: 'successOn', bg: 'successSoft' },
  pdf: { icon: 'file-text', fg: 'infoOn', bg: 'infoSoft' },
  slides: { icon: 'presentation', fg: 'warningOn', bg: 'warningSoft' },
  video: { icon: 'video', fg: 'dangerOn', bg: 'dangerSoft' },
  link: { icon: 'link', fg: 'accent', bg: 'accentSoft' },
};

/** "crdp.org" from "https://www.crdp.org/maps". */
export function hostOf(url: string | undefined): string {
  const m = url ? /^[a-z]+:\/\/(?:www\.)?([^/?#]+)/i.exec(url) : null;
  return m ? m[1] : url ?? '';
}

/** The meta line (prototype `itemMeta`). */
export function materialMeta(m: MaterialItem, t: TFunction, lang: Language): string {
  const parts: string[] = [];
  if (m.category === 'pastPaper' || m.category === 'summary' || m.category === 'studyResource') {
    parts.push(t(`materials.category.${m.category}`));
  }
  parts.push(t(`materials.kind.${m.kind}`));
  switch (m.kind) {
    case 'pdf':
      if (m.pages) {
        parts.push(t('materials.pages', { count: m.pages }));
      }
      if (m.sizeBytes) {
        parts.push(isoLTR(formatBytes(m.sizeBytes, lang)));
      }
      break;
    case 'slides':
      if (m.pages) {
        parts.push(t('materials.slideCount', { count: m.pages }));
      }
      break;
    case 'video':
      if (m.durationSec) {
        parts.push(isoLTR(formatDuration(m.durationSec)));
      }
      break;
    case 'link':
      if (m.url) {
        parts.push(isoLTR(hostOf(m.url)));
      }
      break;
    default:
      break;
  }
  return parts.join(' · ');
}

export function MaterialRow({
  material: m,
  onOpen,
  onDownload,
  download = 'idle',
  progress = 0,
  hidden,
  testID = 'materialRow',
}: MaterialRowProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { language } = useLanguage();
  const pressFeedback = usePressFeedback();
  const visual = KIND_VISUALS[m.kind];
  const meta = materialMeta(m, t, language);
  const isLink = m.kind === 'link';
  const saved = download === 'saved';
  const wifi = m.kind === 'video' && !saved && m.sizeBytes ? t('materials.bestOnWifi', { size: isoLTR(`~${formatBytes(m.sizeBytes, language)}`) }) : undefined;
  const label = [m.title, m.isNew ? t('materials.new') : undefined, meta, wifi, saved ? t('materials.savedOffline') : undefined]
    .filter(Boolean)
    .join(', ');

  let end: React.ReactNode = null;
  // Saved: said under the meta line. At the end it squeezed the title out at large font sizes (C22).
  if (!isLink && download === 'downloading') {
    const percent = Math.round(progress * 100);
    end = (
      <View
        style={[styles.center, { minWidth: theme.layout.minTouch, minHeight: theme.layout.minTouch }]}
        accessible
        accessibilityLabel={t('materials.downloading', { percent })}
        testID={`${testID}.downloading`}
      >
        <ActivityIndicator color={theme.colors.accent} />
      </View>
    );
  } else if (!isLink && !saved && onDownload) {
    end = (
      <IconButton
        icon={download === 'error' ? 'circle-alert' : 'download'}
        variant="plain"
        onPress={onDownload}
        accessibilityLabel={download === 'error' ? `${m.title}, ${t('materials.downloadFailed')}` : t('materials.downloadName', { title: m.title })}
        testID={`${testID}.download`}
      />
    );
  }

  return (
    <View style={[styles.row, { gap: theme.space[2] }, hidden ? { opacity: theme.layout.disabledOpacity } : null]}>
      <Pressable
        testID={testID}
        onPress={onOpen}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityHint={t('materials.openHint')}
        style={({ pressed }) => [
          styles.row,
          styles.main,
          { gap: theme.space[3], minHeight: theme.layout.listRowMinHeight, paddingVertical: theme.space[2] },
          pressFeedback(pressed),
        ]}
      >
        <View
          style={[
            styles.center,
            { width: theme.layout.listIcon, height: theme.layout.listIcon, borderRadius: theme.radius.input, backgroundColor: theme.colors[visual.bg] },
          ]}
        >
          <Icon name={visual.icon} size={theme.layout.iconButtonIcon} color={visual.fg} />
        </View>
        <View style={[styles.text, { gap: theme.space[1] }]}>
          <View style={[styles.row, { gap: theme.space[2] }]}>
            <Text variant="body" weight={700} style={styles.shrink}>
              {m.title}
            </Text>
            {m.isNew ? (
              <View
                testID={`${testID}.new`}
                style={{
                  width: theme.layout.unreadDot,
                  height: theme.layout.unreadDot,
                  borderRadius: theme.radius.pill,
                  backgroundColor: theme.colors.danger,
                }}
              />
            ) : null}
          </View>
          <Text variant="caption" color="textMuted">
            {meta}
          </Text>
          {wifi ? (
            <Text variant="caption" color="warningOn">
              {wifi}
            </Text>
          ) : null}
          {!isLink && saved ? (
            <View style={[styles.row, { gap: theme.space[1] }]} testID={`${testID}.saved`}>
              <Icon name="check" size={theme.space[4]} color="successOn" />
              <Text variant="caption" weight={700} color="successOn" style={styles.shrink}>
                {t('materials.savedOffline')}
              </Text>
            </View>
          ) : null}
        </View>
      </Pressable>
      {end}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  main: { flex: 1, minWidth: 0 },
  text: { flex: 1, minWidth: 0 },
  shrink: { flexShrink: 1 },
  center: { alignItems: 'center', justifyContent: 'center' },
});
