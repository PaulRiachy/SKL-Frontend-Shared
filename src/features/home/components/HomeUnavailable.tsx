// Home in a live build while its data endpoint is missing (API-DRIFT §2a): the CMS quick-access tiles plus a
// "not available yet" note instead of the data cards.
import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { SectionHeader } from '../../../components/data-display/SectionHeader';
import { ErrorState } from '../../../components/feedback/ErrorState';
import { NotAvailableState } from '../../../components/feedback/NotAvailableState';
import { QuickAccessGrid } from '../../../components/navigation/QuickAccessGrid';
import type { buildQuickAccessModel } from '../../../navigation/quickAccessModel';
import { useTheme } from '../../../theme';

interface Props {
  quick: ReturnType<typeof buildQuickAccessModel>;
  cms: { isError: boolean; isPending: boolean; isFetching: boolean; data?: unknown; error: unknown; refetch: () => unknown };
  onOpen: (key: string) => void;
}

export function HomeUnavailable({ quick, cms, onOpen }: Props) {
  const theme = useTheme();
  const { t } = useTranslation();
  return (
    <View style={{ gap: theme.space[4] }}>
      <SectionHeader title={t('home.quickAccess.title')} testID="home.quickTitle" />
      {cms.isError && !cms.data ? (
        <ErrorState
          compact
          error={cms.error}
          onRetry={() => {
            cms.refetch();
          }}
          retrying={cms.isFetching}
          testID="home.quick.error"
        />
      ) : (
        <QuickAccessGrid
          items={quick.items}
          columns={quick.columns}
          rowsPerPage={quick.rowsPerPage}
          alignment={quick.alignment}
          onPress={onOpen}
          loading={cms.isPending}
          testID="home.quick"
        />
      )}
      <NotAvailableState testID="home.unavailable" />
    </View>
  );
}
