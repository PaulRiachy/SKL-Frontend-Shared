// Blueprint C19 AttachmentDropzone. Hand in homework (#13), excuse (doctor's note), report a support issue.
// Prototype `.dropzone` @200: a dashed box "Attach your work · photo or PDF"; once a file is picked it turns
// solid accent on accentSoft and shows the file. We add the three sources the blueprint asks for (camera,
// photos, files), a remove button per file, upload progress and the error line (too large / wrong type).
// The component is pure: the screen picks (services/attachmentPicker.ts), validates and uploads.
import React from 'react';
import { ActivityIndicator, Image, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import type { LocalFile } from '../../../api/files';
import { useLanguage } from '../../../i18n/I18nProvider';
import { useTheme } from '../../../theme';
import { formatNumber } from '../../../utils/format';
import { Button } from '../../primitives/Button';
import { Icon } from '../../primitives/Icon';
import { IconButton } from '../../primitives/IconButton';
import { Text } from '../../primitives/Text';

export type AttachmentKind = 'image' | 'pdf';
export type AttachmentSource = 'camera' | 'photos' | 'files';

export interface AttachmentDropzoneProps {
  accept?: AttachmentKind[];
  /** Default 1. Homework hand-ins allow several pages (C16: 5); sources stay until the limit is reached. */
  maxFiles?: number;
  files: LocalFile[];
  onPick: (source: AttachmentSource) => void;
  onRemove: (index: number) => void;
  /** Upload in progress: files done / files to upload. */
  uploading?: { uploaded: number; total: number };
  /** A translated message (too large, wrong type, upload failed). */
  error?: string;
  /** The empty-state prompt. Default "Attach a photo or PDF". */
  prompt?: string;
  disabled?: boolean;
  testID?: string;
}

function sizeLabel(bytes: number | undefined, lang: Parameters<typeof formatNumber>[1], t: TFunction): string | undefined {
  if (bytes == null) {
    return undefined;
  }
  const mb = bytes / (1024 * 1024);
  return mb >= 1
    ? t('attachments.sizeMb', { size: formatNumber(mb, lang, 1) })
    : t('attachments.sizeKb', { size: formatNumber(Math.max(1, Math.round(bytes / 1024)), lang, 0) });
}

export function AttachmentDropzone({
  accept = ['image', 'pdf'],
  maxFiles = 1,
  files,
  onPick,
  onRemove,
  uploading,
  error,
  prompt,
  disabled,
  testID = 'attachmentDropzone',
}: AttachmentDropzoneProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { language } = useLanguage();
  const busy = !!uploading;
  const hasFiles = files.length > 0;
  const canAdd = !disabled && !busy && files.length < maxFiles;
  const images = accept.includes('image');

  return (
    <View testID={testID} style={{ gap: theme.space[2] }}>
      <View
        style={[
          styles.box,
          hasFiles ? styles.solid : styles.dashed,
          {
            gap: theme.space[3],
            padding: theme.space[4],
            borderRadius: theme.radius.button,
            borderWidth: theme.layout.focusBorder,
            borderColor: error ? theme.colors.danger : hasFiles ? theme.colors.accent : theme.colors.border,
            backgroundColor: hasFiles ? theme.colors.accentSoft : theme.colors.bg,
          },
        ]}
      >
        {hasFiles ? (
          files.map((f, i) => {
            const isImage = f.type.startsWith('image/');
            const size = sizeLabel(f.sizeBytes, language, t);
            return (
              <View key={`${f.uri}-${i}`} style={[styles.fileRow, { gap: theme.space[3] }]} testID={`${testID}.file.${i}`}>
                {isImage ? (
                  <Image
                    source={{ uri: f.uri }}
                    accessibilityIgnoresInvertColors
                    style={{ width: theme.layout.avatar[40], height: theme.layout.avatar[40], borderRadius: theme.radius.badge }}
                  />
                ) : (
                  <View
                    style={[
                      styles.fileIcon,
                      { width: theme.layout.avatar[40], height: theme.layout.avatar[40], borderRadius: theme.radius.badge, backgroundColor: theme.colors.surface },
                    ]}
                  >
                    <Icon name="file-text" color="accent" />
                  </View>
                )}
                <View style={styles.fileText}>
                  <Text variant="bodySmall" weight={700} numberOfLines={1}>
                    {f.name}
                  </Text>
                  {size ? (
                    <Text variant="caption" color="textMuted" tabular>
                      {size}
                    </Text>
                  ) : null}
                </View>
                {busy ? null : (
                  <IconButton
                    icon="x"
                    variant="plain"
                    disabled={disabled}
                    onPress={() => onRemove(i)}
                    accessibilityLabel={t('attachments.remove', { name: f.name })}
                    testID={`${testID}.remove.${i}`}
                  />
                )}
              </View>
            );
          })
        ) : (
          <View style={[styles.center, { gap: theme.space[1] }]}>
            <Icon name="paperclip" color="textMuted" />
            <Text variant="body" weight={700} align="center">
              {prompt ?? t('attachments.prompt')}
            </Text>
            <Text variant="caption" color="textMuted" align="center">
              {t('attachments.limits')}
            </Text>
          </View>
        )}
        {hasFiles && maxFiles > 1 ? (
          <Text variant="caption" color="textMuted" align="center" testID={`${testID}.count`}>
            {t('attachments.count', { count: files.length, max: maxFiles })}
          </Text>
        ) : null}
        {busy && uploading ? (
          <View style={[styles.fileRow, { gap: theme.space[2] }]} accessibilityLiveRegion="polite" testID={`${testID}.uploading`}>
            <ActivityIndicator color={theme.colors.accent} />
            <Text variant="caption" color="textMuted">
              {t('attachments.uploading', { done: Math.min(uploading.uploaded + 1, uploading.total), total: uploading.total })}
            </Text>
          </View>
        ) : null}
        {canAdd ? (
          <View style={[styles.sources, { gap: theme.space[2] }]}>
            {images ? (
              <Button
                label={t('attachments.camera')}
                icon="camera"
                variant="secondary"
                fullWidth={false}
                onPress={() => onPick('camera')}
                testID={`${testID}.camera`}
              />
            ) : null}
            {images ? (
              <Button
                label={t('attachments.photos')}
                icon="image"
                variant="secondary"
                fullWidth={false}
                onPress={() => onPick('photos')}
                testID={`${testID}.photos`}
              />
            ) : null}
            <Button
              label={t('attachments.files')}
              icon="file-text"
              variant="secondary"
              fullWidth={false}
              onPress={() => onPick('files')}
              testID={`${testID}.files`}
            />
          </View>
        ) : null}
      </View>
      {/* Always mounted: a live region that appears together with its text is not read out. */}
      <View accessibilityLiveRegion="polite">
        {error ? (
          <Text variant="caption" color="dangerOn" accessibilityRole="alert" testID={`${testID}.error`}>
            {error}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignSelf: 'stretch' },
  solid: { borderStyle: 'solid' },
  dashed: { borderStyle: 'dashed' },
  center: { alignItems: 'center' },
  fileRow: { flexDirection: 'row', alignItems: 'center' },
  fileIcon: { alignItems: 'center', justifyContent: 'center' },
  fileText: { flex: 1, minWidth: 0 },
  sources: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
});
