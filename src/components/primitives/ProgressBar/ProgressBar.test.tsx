// ProgressBar: clamps the value, is read as a progressbar only when labelled.
import React from 'react';
import { screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { ProgressBar } from './ProgressBar';

it('labelled: a progressbar with a clamped value', async () => {
  await renderWithProviders(<ProgressBar value={1.4} accessibilityLabel="Release" testID="pb" />);
  const bar = screen.getByLabelText('Release');
  expect(bar.props.accessibilityRole).toBe('progressbar');
  expect(bar.props.accessibilityValue).toEqual({ min: 0, max: 100, now: 100 });
});

it('unlabelled: hidden from screen readers (the row reads it)', async () => {
  await renderWithProviders(<ProgressBar value={0.5} testID="pb" />);
  expect(screen.getByTestId('pb', { includeHiddenElements: true }).props.accessibilityRole).toBeUndefined();
});
