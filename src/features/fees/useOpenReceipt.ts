// "Download PDF" of a receipt (#32), in the receipt sheet and after a payment (#31): fetches the short-lived link on tap
// and opens it outside the app. A failure is an `error` text for the sheet, which stays open for another try.
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { errorMessageKey } from '../../api/errors';
import { useToast } from '../../components/overlays/Toast';
import { openExternal } from '../../services/openExternal';
import { haptics } from '../../utils/haptics';
import { useReceipt } from './api';

export function useOpenReceipt() {
  const { t } = useTranslation();
  const toast = useToast();
  const receipt = useReceipt();
  const [error, setError] = useState<string | null>(null);

  const open = async (receiptId: string): Promise<void> => {
    setError(null);
    let url: string;
    try {
      url = (await receipt.mutateAsync(receiptId)).url;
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

  return { open, error, isPending: receipt.isPending };
}
