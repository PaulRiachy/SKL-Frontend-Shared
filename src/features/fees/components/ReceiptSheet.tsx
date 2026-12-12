// #32 Payment receipt (spec-screens #32, prototype P `viewReceipt` @3177): what was paid, then "Download PDF".
// The signed link is fetched on tap (short-lived) and opens outside the app, like the report-card PDF (C17).
// No "Reference" row: the fee item has no reference code (to ask the backend, ADR-029).
import React, { useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { errorMessageKey } from '../../../api/errors';
import type { FeeItem, PaymentMethod } from '../../../api/types/fees';
import { KeyValueCard, type KeyValueRow } from '../../../components/data-display/KeyValueCard';
import { Callout } from '../../../components/feedback/Callout';
import { BottomSheet } from '../../../components/overlays/BottomSheet';
import { useToast } from '../../../components/overlays/Toast';
import { Button } from '../../../components/primitives/Button';
import { statusTone } from '../../../components/primitives/StatusBadge';
import { Text } from '../../../components/primitives/Text';
import { isoRanges } from '../../../i18n/isoLTR';
import { useLanguage } from '../../../i18n/I18nProvider';
import { openExternal } from '../../../services/openExternal';
import { useTheme } from '../../../theme';
import { formatDay } from '../../../utils/dates';
import { formatUSD } from '../../../utils/format';
import { haptics } from '../../../utils/haptics';
import { useReceipt } from '../api';

const METHODS: readonly PaymentMethod[] = ['card', 'bankTransfer', 'omt', 'whish', 'cash'];

export interface ReceiptSheetProps {
  /** A paid fee; null closes the sheet. */
  fee: FeeItem | null;
  onClose: () => void;
}

export function ReceiptSheet({ fee, onClose }: ReceiptSheetProps) {
  const { t } = useTranslation();
  return (
    <BottomSheet visible={!!fee} onClose={onClose} title={t('fees.receipt.title')} testID="receipt">
      {fee ? <Body key={fee.feeId} fee={fee} onClose={onClose} /> : null}
    </BottomSheet>
  );
}

function Body({ fee, onClose }: { fee: FeeItem; onClose: () => void }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { language } = useLanguage();
  const toast = useToast();
  const receipt = useReceipt();
  const [error, setError] = useState<string | null>(null);

  const rows: KeyValueRow[] = [
    { key: 'amount', label: t('fees.receipt.amount'), value: formatUSD(fee.amount, language), tabular: true },
    { key: 'status', label: t('fees.receipt.status'), badge: { label: t('fees.paid'), tone: statusTone('paid') } },
  ];
  if (fee.paidOn) {
    rows.push({ key: 'date', label: t('fees.receipt.date'), value: formatDay(fee.paidOn, language, 'long') });
  }
  // An unknown method from the server shows no row rather than a raw code.
  if (fee.method && METHODS.includes(fee.method)) {
    rows.push({ key: 'method', label: t('fees.receipt.method'), value: t(`fees.method.${fee.method}`) });
  }

  const download = async () => {
    if (!fee.receiptId) {
      return;
    }
    setError(null);
    let url: string;
    try {
      url = (await receipt.mutateAsync(fee.receiptId)).url;
    } catch (e) {
      haptics.error();
      setError(t(errorMessageKey(e)));
      return;
    }
    try {
      await openExternal(url);
      haptics.light();
      toast.show({ tone: 'success', message: t('fees.receipt.opened') });
    } catch {
      haptics.error();
      setError(t('settings.linkFailed'));
    }
  };

  return (
    <View style={{ gap: theme.space[4] }}>
      <Text variant="bodySmall" color="textMuted" testID="receipt.what">
        {[fee.title, fee.detail && language === 'ar' ? isoRanges(fee.detail) : fee.detail].filter(Boolean).join(' · ')}
      </Text>
      <KeyValueCard rows={rows} testID="receipt.details" />
      {/* In the sheet, not a toast: the sheet stays open for another try. */}
      {error ? (
        <View accessibilityLiveRegion="polite">
          <Callout tone="danger" title={error} testID="receipt.error" />
        </View>
      ) : null}
      <Button
        label={t('fees.receipt.download')}
        icon="download"
        loading={receipt.isPending}
        onPress={() => {
          download();
        }}
        testID="receipt.download"
      />
      <Button variant="secondary" label={t('common.close')} onPress={onClose} testID="receipt.done" />
    </View>
  );
}
