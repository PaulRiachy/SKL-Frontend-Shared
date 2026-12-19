// A feature whose backend endpoint does not exist yet (ADR-049/051, API-DRIFT §2). Shown in live and hybrid
// builds only: mock builds keep the feature. See `useFeatureAvailable`.
import React from 'react';
import { useTranslation } from 'react-i18next';
import { EmptyState } from './EmptyState';

export function NotAvailableState({ testID }: { testID?: string }) {
  const { t } = useTranslation();
  return <EmptyState icon="clock" title={t('states.notAvailable.title')} message={t('states.notAvailable.body')} testID={testID} />;
}
