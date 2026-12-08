// Blueprint C56 AgendaDayCard: the signature block (prototype `.ag-sig` @1068, C45 Callout family).
// - signed: "Parent signature" + Signed badge, the signature image (white box, 92 tall: the ink is dark on
//   white in both modes, like paper), "Signed by Fadi Haddad · Tue 10 Nov, 19:50", and for parents the note.
// - unsigned: warning tint, "Ask your parent to sign the agenda in the parent app." (students; parents get
//   their Sign button in C24 through `action`).
// - upcoming: dashed border, "Signature opens on the day."
// The image URI comes from GET /files/{imageFileId} (the screen resolves it); until then a skeleton box.
import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { AgendaDayStatus, AgendaSignature as AgendaSignatureData } from '../../../api/types/agenda';
import { useLanguage } from '../../../i18n/I18nProvider';
import { useTheme } from '../../../theme';
import { formatDay, formatTime } from '../../../utils/dates';
import { SkeletonBone } from '../../feedback/Skeleton';
import { Icon } from '../../primitives/Icon';
import { StatusBadge } from '../../primitives/StatusBadge';
import { Text } from '../../primitives/Text';

export interface AgendaSignatureProps {
  status: AgendaDayStatus;
  signature?: AgendaSignatureData;
  /** Resolved link of `signature.imageFileId`. */
  imageUri?: string;
  /** Unsigned day: the hint under the title (default: ask your parent). */
  unsignedText?: string;
  /** Unsigned day: e.g. the parent's Sign button (C24). */
  action?: React.ReactNode;
  testID?: string;
}

export function AgendaSignature({ status, signature, imageUri, unsignedText, action, testID = 'agendaSignature' }: AgendaSignatureProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { language } = useLanguage();
  const signed = status === 'signed' && !!signature;
  const upcoming = status === 'upcoming';

  const box = signed
    ? { bg: theme.colors.surface, border: theme.colors.success, style: 'solid' as const }
    : upcoming
      ? { bg: theme.colors.bg, border: theme.colors.border, style: 'dashed' as const }
      : { bg: theme.colors.warningSoft, border: theme.colors.warning, style: 'solid' as const };

  return (
    <View
      testID={`${testID}.${signed ? 'signed' : status}`}
      style={{
        gap: theme.space[3],
        padding: theme.space[4],
        borderRadius: theme.radius.card,
        borderWidth: theme.layout.hairline,
        borderStyle: box.style,
        borderColor: box.border,
        backgroundColor: box.bg,
      }}
    >
      <View style={[styles.row, { gap: theme.space[2] }]} accessibilityRole="header">
        <Icon name="signature" size={theme.space[4]} color={signed ? 'success' : upcoming ? 'textMuted' : 'warningOn'} />
        <Text variant="overline" color={signed ? 'textMuted' : upcoming ? 'textMuted' : 'warningOn'} style={styles.grow}>
          {t('agenda.signature')}
        </Text>
        {upcoming ? null : (
          <StatusBadge label={t(`agenda.status.${signed ? 'signed' : 'unsigned'}`)} tone={signed ? 'success' : 'warning'} size="S" />
        )}
      </View>

      {signed && signature ? (
        <>
          <View
            style={[
              styles.imageBox,
              {
                height: theme.layout.signatureHeight,
                borderRadius: theme.radius.input,
                borderWidth: theme.layout.hairline,
                borderColor: theme.colors.border,
                backgroundColor: theme.colors.paper,
              },
            ]}
          >
            {imageUri ? (
              <Image
                testID={`${testID}.image`}
                source={{ uri: imageUri }}
                resizeMode="contain"
                style={styles.image}
                accessibilityRole="image"
                accessibilityLabel={t('agenda.signatureImage', { name: signature.signer })}
              />
            ) : (
              <SkeletonBone height={theme.layout.signatureHeight} />
            )}
          </View>
          <Text variant="caption" color="textMuted" testID={`${testID}.signedBy`}>
            {t('agenda.signedBy', {
              name: signature.signer,
              day: formatDay(signature.signedAt, language, 'medium'),
              time: formatTime(signature.signedAt),
            })}
          </Text>
          {signature.note ? (
            <View testID={`${testID}.note`} style={{ gap: theme.space[1] }}>
              <Text variant="caption" weight={700} color="textMuted">
                {t('agenda.noteFromParent')}
              </Text>
              <Text variant="bodySmall">{signature.note}</Text>
            </View>
          ) : null}
        </>
      ) : upcoming ? (
        <Text variant="bodySmall" color="textMuted">
          {t('agenda.signatureOpens')}
        </Text>
      ) : (
        <>
          <Text variant="bodySmall" color="warningOn">
            {unsignedText ?? t('agenda.askParent')}
          </Text>
          {action}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  grow: { flex: 1 },
  // `paper` (white in both modes): the signature ink is dark (prototype `.ag-sig` image box is white).
  imageBox: { overflow: 'hidden', justifyContent: 'center' },
  image: { width: '100%', height: '100%' },
});
