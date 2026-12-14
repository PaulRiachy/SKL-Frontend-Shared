// #24 View signature (spec-screens #24, prototype P `agView` @1713, shot-p-agview). Parents: the signature image, who
// signed and when, and the note to the teacher.
import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { AgendaDay } from '../../../api/types/agenda';
import { SignatureImage } from '../../../components/domain/AgendaDayCard';
import { BottomSheet } from '../../../components/overlays/BottomSheet';
import { Button } from '../../../components/primitives/Button';
import { Card } from '../../../components/primitives/Card';
import { Text } from '../../../components/primitives/Text';
import { useLanguage } from '../../../i18n/I18nProvider';
import { useTheme } from '../../../theme';
import { formatDay, formatTime } from '../../../utils/dates';
import { useSignaturePicture } from '../api';

export interface ViewSignatureSheetProps {
  /** Open when set (a signed day). */
  day: AgendaDay | null;
  childName: string;
  onClose: () => void;
}

export function ViewSignatureSheet({ day, childName, onClose }: ViewSignatureSheetProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { language } = useLanguage();
  const signature = day?.signature;
  const picture = useSignaturePicture(signature?.imageFileId);
  return (
    <BottomSheet
      visible={!!signature}
      onClose={onClose}
      title={t('agenda.signature')}
      footer={<Button variant="secondary" label={t('common.close')} onPress={onClose} testID="signatureSheet.closeButton" />}
      testID="signatureSheet"
    >
      {day && signature ? (
        <View style={{ gap: theme.space[4] }}>
          <Text variant="bodySmall" color="textMuted">
            {`${childName} · ${formatDay(day.date, language, 'medium')}`}
          </Text>
          <SignatureImage
            signer={signature.signer}
            uri={picture.uri}
            error={picture.error}
            onRetry={picture.retry}
            height={theme.layout.signaturePad.height}
            testID="signatureSheet"
          />
          <Card testID="signatureSheet.details">
            <View style={{ gap: theme.space[3] }}>
              <Text variant="body">
                {t('agenda.signedBy', {
                  name: signature.signer,
                  day: formatDay(signature.signedAt, language, 'medium'),
                  time: formatTime(signature.signedAt),
                })}
              </Text>
              {signature.note ? (
                <View testID="signatureSheet.note" style={{ gap: theme.space[1] }}>
                  <Text variant="caption" weight={700} color="textMuted">
                    {t('agenda.noteFromParent')}
                  </Text>
                  <Text variant="body">{signature.note}</Text>
                </View>
              ) : null}
            </View>
          </Card>
        </View>
      ) : null}
    </BottomSheet>
  );
}
