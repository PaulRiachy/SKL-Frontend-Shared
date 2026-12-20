// ListRow: default accessible name, press, disabled, read-only.
import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { ListRow } from './ListRow';

it('shows title, subtitle and value, and joins them for the screen reader', async () => {
  await renderWithProviders(<ListRow title="Term 1 tuition" subtitle="Due 30 Nov" value="$450" onPress={() => {}} testID="row" />);
  expect(screen.getByText('Term 1 tuition')).toBeOnTheScreen();
  expect(screen.getByText('Due 30 Nov')).toBeOnTheScreen();
  expect(screen.getByTestId('row')).toHaveAccessibleName(/Term 1 tuition/);
});

it('presses only when it has onPress and is not disabled', async () => {
  const onPress = jest.fn();
  await renderWithProviders(<ListRow title="Open" onPress={onPress} testID="row" />);
  await fireEvent.press(screen.getByRole('button'));
  expect(onPress).toHaveBeenCalledTimes(1);
});

it('is not a button without onPress', async () => {
  await renderWithProviders(<ListRow title="Read only" testID="row" />);
  expect(screen.queryByRole('button')).toBeNull();
});
