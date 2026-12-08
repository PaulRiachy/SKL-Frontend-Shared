// Blueprint C49 EmptyState: title, message, optional action.
import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { EmptyState } from './EmptyState';

it('shows title and message, with an action when given', async () => {
  const onAction = jest.fn();
  await renderWithProviders(
    <EmptyState
      testID="homework.empty"
      icon="clipboard-list"
      title="No homework due"
      message="Enjoy your evening"
      actionLabel="See past homework"
      onAction={onAction}
    />,
  );
  expect(screen.getByRole('header', { name: 'No homework due' })).toBeOnTheScreen();
  expect(screen.getByText('Enjoy your evening')).toBeOnTheScreen();
  await fireEvent.press(screen.getByTestId('homework.empty.action'));
  expect(onAction).toHaveBeenCalled();
});

it('has no button without an action', async () => {
  await renderWithProviders(<EmptyState title="No messages" />);
  expect(screen.queryByRole('button')).toBeNull();
});
