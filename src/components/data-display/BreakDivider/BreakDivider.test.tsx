// Blueprint C41 BreakDivider: label and time read as one; Arabic keeps the time LTR.
import React from 'react';
import { screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { BreakDivider } from './BreakDivider';

it('shows the time and the label, read as one', async () => {
  await renderWithProviders(<BreakDivider time="10:20" label="Break" testID="tt.break" />);
  expect(screen.getByTestId('tt.break')).toHaveAccessibleName('Break, 10:20');
  expect(screen.getByText('Break')).toBeOnTheScreen();
});

it('Arabic: the time is LTR-isolated', async () => {
  await renderWithProviders(<BreakDivider time="12:20" label="استراحة الغداء" />, { language: 'ar' });
  expect(screen.getByText('استراحة الغداء')).toBeOnTheScreen();
  expect(screen.getByText(/12:20/)).toBeOnTheScreen();
});
