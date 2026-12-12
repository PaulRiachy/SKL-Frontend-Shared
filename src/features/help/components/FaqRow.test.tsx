import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { FaqRow } from './FaqRow';

it('opens and closes the answer', async () => {
  await renderWithProviders(<FaqRow question="Why?" answer="Because." />);
  expect(screen.queryByText('Because.')).toBeNull();
  expect(screen.getByRole('button', { name: 'Why?' })).toBeCollapsed();
  await fireEvent.press(screen.getByRole('button', { name: 'Why?' }));
  expect(screen.getByText('Because.')).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Why?' })).toBeExpanded();
  await fireEvent.press(screen.getByRole('button', { name: 'Why?' }));
  expect(screen.queryByText('Because.')).toBeNull();
});
