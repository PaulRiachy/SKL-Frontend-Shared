// Blueprint C29 StatusBadge: the fixed status → tone map, …Soft fill with …On text (ADR-015), sizes.
import React from 'react';
import { screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { palette } from '../../../theme';
import { StatusBadge, statusTone } from './StatusBadge';

it('maps statuses as the blueprint fixes them', () => {
  expect(
    (['todo', 'missing', 'submitted', 'marked', 'present', 'late', 'absent', 'excused', 'unpaid', 'paid'] as const).map(statusTone),
  ).toEqual(['info', 'danger', 'neutral', 'success', 'success', 'warning', 'danger', 'info', 'warning', 'success']);
});

it('uses the Soft fill and the On text colour, radius 8', async () => {
  await renderWithProviders(<StatusBadge label="Late" tone="warning" testID="b" />);
  expect(screen.getByTestId('b')).toHaveStyle({ backgroundColor: palette.light.warningSoft, borderRadius: 8, minHeight: 24 });
  expect(screen.getByText('Late')).toHaveStyle({ color: palette.light.warningOn });
});

it('size S is shorter, neutral tone and dark mode', async () => {
  await renderWithProviders(<StatusBadge label="Submitted" tone="neutral" size="S" testID="b" />, { appearance: 'dark' });
  expect(screen.getByTestId('b')).toHaveStyle({ backgroundColor: palette.dark.neutralSoft, minHeight: 20 });
  expect(screen.getByText('Submitted')).toHaveStyle({ color: palette.dark.neutralOn });
});
