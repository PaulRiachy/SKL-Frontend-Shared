// Blueprint C37 ProgressRow: one button with title, meta, value and mention; "—" without a mark.
import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { ProgressRow } from './ProgressRow';

it('reads and presses', async () => {
  const onPress = jest.fn();
  await renderWithProviders(<ProgressRow code="M" title="Mathematics" meta="3 marks" value={17.9} mention="excellent" onPress={onPress} />);
  await fireEvent.press(screen.getByLabelText('Mathematics, 3 marks, 17.9 out of 20, Excellent'));
  expect(onPress).toHaveBeenCalled();
});

it('no mark yet', async () => {
  await renderWithProviders(<ProgressRow code="Hi" title="History" value={null} />);
  expect(screen.getByText('—')).toBeOnTheScreen();
  expect(screen.getByLabelText('History, No mark yet')).toBeOnTheScreen();
});
