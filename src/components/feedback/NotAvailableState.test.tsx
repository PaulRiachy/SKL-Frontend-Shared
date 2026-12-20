// NotAvailableState: renders the shared empty state with its testID.
import React from 'react';
import { screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../test-utils/renderWithProviders';
import { NotAvailableState } from './NotAvailableState';

it('renders with the given testID', async () => {
  await renderWithProviders(<NotAvailableState testID="na" />);
  expect(screen.getByTestId('na')).toBeOnTheScreen();
});
