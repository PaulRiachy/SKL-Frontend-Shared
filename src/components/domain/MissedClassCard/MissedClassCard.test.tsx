// Blueprint C57 MissedClassCard: title, the absence line, one button per lesson.
import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { MissedClassCard } from './MissedClassCard';

const missed = { date: '2026-11-06', reason: 'excused', lessons: ['Mathematics · Ch.3 Radicals — simplifying', 'English · Reading'] };

it('lists the missed lessons and opens one', async () => {
  const onOpen = jest.fn();
  await renderWithProviders(<MissedClassCard missed={missed} onOpen={onOpen} />);
  expect(screen.getByText('Missed a class?')).toBeOnTheScreen();
  expect(screen.getByText('You were absent on Fri 6 Nov (excused)')).toBeOnTheScreen();
  await fireEvent.press(screen.getByTestId('missedClassCard.lesson.1'));
  expect(onOpen).toHaveBeenCalledWith(1);
});

it('French', async () => {
  await renderWithProviders(<MissedClassCard missed={missed} onOpen={() => {}} />, { language: 'fr' });
  expect(screen.getByText('Vous avez manqué un cours ?')).toBeOnTheScreen();
});

it('Arabic dark', async () => {
  await renderWithProviders(<MissedClassCard missed={{ ...missed, reason: 'unexcused' }} onOpen={() => {}} />, { language: 'ar', appearance: 'dark' });
  expect(screen.getByText('فاتتك حصة؟')).toBeOnTheScreen();
});
