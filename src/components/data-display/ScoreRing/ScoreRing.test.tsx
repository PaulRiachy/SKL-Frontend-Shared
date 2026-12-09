// Blueprint C35 ScoreRing: value with one decimal, the API mention, rank only when sent.
import React from 'react';
import { screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { ScoreRing } from './ScoreRing';

it('reads value, mention and rank as one element', async () => {
  await renderWithProviders(<ScoreRing value={16} mention="excellent" rank={4} classSize={28} />);
  expect(screen.getByText('16.0')).toBeOnTheScreen();
  expect(screen.getByLabelText('General average 16.0 out of 20, Excellent, Rank 4 of 28')).toBeOnTheScreen();
});

it('rank hidden when the API leaves it out', async () => {
  await renderWithProviders(<ScoreRing value={15.6} mention="veryGood" />);
  expect(screen.queryByTestId('scoreRing.rank')).toBeNull();
  expect(screen.getByText('Very good')).toBeOnTheScreen();
});

it('no mark yet: a dash, no mention', async () => {
  await renderWithProviders(<ScoreRing value={null} mention={null} />);
  expect(screen.getByText('—')).toBeOnTheScreen();
  expect(screen.getByLabelText('General average: No mark yet')).toBeOnTheScreen();
});

it('French decimal comma', async () => {
  await renderWithProviders(<ScoreRing value={15.6} mention="veryGood" />, { language: 'fr' });
  expect(screen.getByText('15,6')).toBeOnTheScreen();
});

it('Arabic: Latin digits, Arabic mention', async () => {
  await renderWithProviders(<ScoreRing value={15.6} mention="veryGood" />, { language: 'ar' });
  expect(screen.getByText('15.6')).toBeOnTheScreen();
  expect(screen.getByText('المعدل العام')).toBeOnTheScreen();
});
