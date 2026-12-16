// C31 AssessmentRow: meta line, average or "Not graded", Published/Draft badge, one button.
import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { AssessmentRow } from './AssessmentRow';

it('published with an average: one button with everything it shows', async () => {
  const onPress = jest.fn();
  await renderWithProviders(
    <AssessmentRow title="Quiz — Radicals" type="quiz" maxScore={20} weightPct={15} status="published" avg={14.3} onPress={onPress} testID="a" />,
  );
  const row = screen.getByRole('button', { name: 'Quiz — Radicals, Quiz · out of 20 · 15% weight, average 14.3 out of 20, Published' });
  await fireEvent.press(row);
  expect(onPress).toHaveBeenCalled();
  expect(screen.getByTestId('a.avg')).toHaveTextContent('14.3/20');
});

it('a draft nobody marked: Not graded + Draft, in French', async () => {
  await renderWithProviders(
    <AssessmentRow title="Examen du 1er trimestre" type="exam" maxScore={20} weightPct={40} status="draft" avg={null} testID="a" />,
    { language: 'fr' },
  );
  expect(screen.getByTestId('a.notGraded')).toHaveTextContent('Non notée');
  expect(screen.getByText('Brouillon')).toBeOnTheScreen();
  expect(screen.getByText('Examen · sur 20 · coefficient 40 %')).toBeOnTheScreen();
});
