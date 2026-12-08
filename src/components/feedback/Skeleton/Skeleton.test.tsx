// Blueprint C47 Skeleton: one "Loading…" element, bones hidden from screen readers, every variant renders.
import React from 'react';
import { screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { Skeleton, type SkeletonVariant } from './Skeleton';

it('is read as one busy "Loading…" element', async () => {
  await renderWithProviders(<Skeleton testID="sk" />);
  const sk = screen.getByTestId('sk');
  expect(sk).toHaveAccessibleName('Loading…');
  expect(sk).toBeBusy();
});

it.each<SkeletonVariant>(['list', 'card', 'tiles', 'text'])('renders the %s variant', async variant => {
  await renderWithProviders(<Skeleton testID="sk" variant={variant} count={2} />);
  expect(screen.getByTestId('sk')).toBeOnTheScreen();
});

it('translates the label', async () => {
  await renderWithProviders(<Skeleton testID="sk" />, { language: 'fr' });
  expect(screen.getByTestId('sk').props.accessibilityLabel).not.toBe('Loading…');
});
