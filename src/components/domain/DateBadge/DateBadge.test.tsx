// Blueprint C42 DateBadge: weekday, day, month; hidden from screen readers (the row reads the date).
import React from 'react';
import { screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { DateBadge } from './DateBadge';

it('shows Thu 26 Nov', async () => {
  await renderWithProviders(<DateBadge date="2026-11-26" variant="next" />);
  expect(screen.getByText('Thu', { includeHiddenElements: true })).toBeTruthy();
  expect(screen.getByText('26', { includeHiddenElements: true })).toBeTruthy();
  expect(screen.getByText('Nov', { includeHiddenElements: true })).toBeTruthy();
  expect(screen.queryByText('26')).toBeNull();
});

it('Arabic month name', async () => {
  await renderWithProviders(<DateBadge date="2026-11-26" />, { language: 'ar' });
  expect(screen.getByText('تشرين الثاني', { includeHiddenElements: true })).toBeTruthy();
});
