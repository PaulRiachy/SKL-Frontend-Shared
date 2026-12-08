// Blueprint C65 AttendanceCounts: four chips in order, each read as "Label: n".
import React from 'react';
import { screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { AttendanceCounts } from './AttendanceCounts';

it('shows the four counts', async () => {
  await renderWithProviders(<AttendanceCounts counts={{ present: 31, late: 1, absent: 0, excused: 1 }} />);
  expect(screen.getByLabelText('Present: 31')).toBeOnTheScreen();
  expect(screen.getByLabelText('Late: 1')).toBeOnTheScreen();
  expect(screen.getByLabelText('Absent: 0')).toBeOnTheScreen();
  expect(screen.getByLabelText('Excused: 1')).toBeOnTheScreen();
});

it('French labels', async () => {
  await renderWithProviders(<AttendanceCounts counts={{ present: 31, late: 1, absent: 0, excused: 1 }} />, { language: 'fr' });
  expect(screen.getByLabelText('Présent: 31')).toBeOnTheScreen();
});
