// C31 ScorePill: raw score on the toneFor20 tone, "–" when not marked, "Abs." when absent; scoreLabel words.
import React from 'react';
import { screen } from '@testing-library/react-native';
import { i18n } from '../../../i18n';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { ScorePill, scoreLabel } from './ScorePill';

it('shows the raw score, or a dash when not marked', async () => {
  await renderWithProviders(<ScorePill score={17.5} maxScore={20} testID="p" />);
  expect(screen.getByTestId('p.value', { includeHiddenElements: true })).toHaveTextContent('17.5');
  await renderWithProviders(<ScorePill score={null} maxScore={20} testID="p" />);
  expect(screen.getByTestId('p.value', { includeHiddenElements: true })).toHaveTextContent('–');
});

it('absent: Abs. (French)', async () => {
  await renderWithProviders(<ScorePill score={null} isAbsent maxScore={20} testID="p" />, { language: 'fr' });
  expect(screen.getByTestId('p.value', { includeHiddenElements: true })).toHaveTextContent('Abs.');
});

it('is hidden from screen readers; scoreLabel gives the words', async () => {
  await renderWithProviders(<ScorePill score={35} maxScore={40} testID="p" />);
  expect(screen.queryByTestId('p')).toBeNull();
  expect(scoreLabel(i18n.t, 'en', 35, 40)).toBe('35 out of 40');
  expect(scoreLabel(i18n.t, 'en', null, 40)).toBe('Not marked');
  expect(scoreLabel(i18n.t, 'en', null, 40, true)).toBe('Absent');
});
