// C31 StudentAverageRow: one button with the name, the average and the mention; "—" before a mark; trailing slot.
import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { ScorePill } from '../ScorePill';
import { StudentAverageRow } from './StudentAverageRow';

it('reads as one button and opens on press', async () => {
  const onPress = jest.fn();
  await renderWithProviders(<StudentAverageRow fullName="Aya Hassan" average={17.1} mention="excellent" onPress={onPress} testID="row" />);
  const row = screen.getByRole('button', { name: 'Aya Hassan, 17.1 out of 20, Excellent' });
  await fireEvent.press(row);
  expect(onPress).toHaveBeenCalled();
  expect(screen.getByTestId('row.value')).toHaveTextContent('17.1/20');
});

it('no published mark: a dash', async () => {
  await renderWithProviders(<StudentAverageRow fullName="Tala Aoun" testID="row" />);
  expect(screen.getByTestId('row.none', { includeHiddenElements: true })).toBeTruthy();
});

it('a trailing pill replaces the average (Arabic)', async () => {
  await renderWithProviders(
    <StudentAverageRow fullName="Tala Aoun" trailing={<ScorePill score={13.5} maxScore={20} />} trailingLabel="13.5 out of 20" onPress={() => {}} />,
    { language: 'ar' },
  );
  expect(screen.getByRole('button', { name: 'Tala Aoun, 13.5 out of 20' })).toBeOnTheScreen();
});
