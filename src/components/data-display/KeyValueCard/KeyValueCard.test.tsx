// Blueprint C44 KeyValueCard: label / value rows, badge rows, each row read as one element.
import React from 'react';
import { screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { KeyValueCard } from './KeyValueCard';

it('renders value and badge rows, each read as "label, value"', async () => {
  await renderWithProviders(
    <KeyValueCard
      testID="receipt"
      rows={[
        { key: 'amount', label: 'Amount', value: '$450', tabular: true },
        { key: 'status', label: 'Status', badge: { label: 'Paid', tone: 'success' } },
      ]}
    />,
  );
  expect(screen.getByLabelText('Amount, $450')).toBeOnTheScreen();
  expect(screen.getByTestId('receipt.status')).toHaveAccessibleName('Status, Paid');
  expect(screen.getByText('Paid', { includeHiddenElements: true })).toBeOnTheScreen();
});
