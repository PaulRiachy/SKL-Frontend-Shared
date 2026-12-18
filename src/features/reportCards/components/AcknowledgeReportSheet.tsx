// #18 Acknowledge report card (spec-screens #18, prototype P `ackReport` @3044). Parents: the name (filled in) and "I have
// read this report card and discussed it with my child". Signing without the tick shows why, as in the prototype.
// 409 (the other parent signed) says so and shows the signed card.
import React, { useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { errorMessageKey, isAppError } from '../../../api/errors';
import type { ReportCard } from '../../../api/types/reportCards';
import { useAuth } from '../../../auth/AuthProvider';
import { Callout } from '../../../components/feedback/Callout';
import { BottomSheet } from '../../../components/overlays/BottomSheet';
import { useToast } from '../../../components/overlays/Toast';
import { Button } from '../../../components/primitives/Button';
import { Checkbox } from '../../../components/primitives/Checkbox';
import { Text } from '../../../components/primitives/Text';
import { TextField } from '../../../components/primitives/TextField';
import { useMounted } from '../../../hooks/useMounted';
import { useLanguage } from '../../../i18n/I18nProvider';
import { isoLTR } from '../../../i18n/isoLTR';
import { useTheme } from '../../../theme';
import { haptics } from '../../../utils/haptics';
import { useAcknowledgeReportCard } from '../api';

export interface AcknowledgeReportSheetProps {
  visible: boolean;
  card: ReportCard;
  onClose: () => void;
}

export function AcknowledgeReportSheet({ visible, card, onClose }: AcknowledgeReportSheetProps) {
  const { t } = useTranslation();
  return (
    <BottomSheet visible={visible} onClose={onClose} variant="full" title={t('reportCards.sign.title')} testID="ackSheet">
      {visible ? <Form card={card} onClose={onClose} /> : null}
    </BottomSheet>
  );
}

function Form({ card, onClose }: { card: ReportCard; onClose: () => void }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { user } = useAuth();
  const toast = useToast();
  const mounted = useMounted();
  const [name, setName] = useState(user?.fullName ?? '');
  const [read, setRead] = useState(false);
  const [tried, setTried] = useState(false);
  const [error, setError] = useState<string | undefined>();

  const acknowledge = useAcknowledgeReportCard(card.id, {
    onSuccess: () => {
      haptics.light();
      toast.show({ tone: 'success', message: t('reportCards.sign.done') });
      if (mounted.current) {
        onClose();
      }
    },
    onError: e => {
      haptics.error();
      const signedMeanwhile = isAppError(e) && e.status === 409;
      const message = t(signedMeanwhile ? 'errors.REPORT_CARD_ALREADY_ACKNOWLEDGED' : errorMessageKey(e));
      if (mounted.current && !signedMeanwhile) {
        setError(message);
        return;
      }
      toast.show({ tone: signedMeanwhile ? 'info' : 'error', message });
      if (mounted.current) {
        onClose();
      }
    },
  });
  const busy = acknowledge.isPending;

  const submit = () => {
    setTried(true);
    if (!read || !name.trim()) {
      haptics.error();
      return;
    }
    setError(undefined);
    acknowledge.mutate(name);
  };

  return (
    <View style={{ gap: theme.space[4] }}>
      <Text variant="bodySmall" color="textMuted" testID="ackSheet.card">
        {`${card.student.fullName} · ${card.term} · ${language === 'ar' ? isoLTR(card.year) : card.year}`}
      </Text>
      <TextField
        label={t('reportCards.sign.name')}
        value={name}
        onChange={setName}
        error={name.trim() ? undefined : t('signature.nameRequired')}
        disabled={busy}
        autoComplete="name"
        testID="ackSheet.name"
      />
      <Checkbox checked={read} onChange={setRead} label={t('reportCards.sign.read')} disabled={busy} testID="ackSheet.read" />
      {tried && !read ? <Callout announce tone="danger" title={t('reportCards.sign.tick')} testID="ackSheet.tick" /> : null}
      {error ? <Callout announce tone="danger" title={error} testID="ackSheet.error" /> : null}
      <Button label={t('reportCards.sign.submit')} icon="signature" loading={busy} onPress={submit} testID="ackSheet.submit" />
    </View>
  );
}
