// Icon primitive: direction icons mirror in RTL only (RNTL pattern for C10+).
import React from 'react';
import { screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { Icon } from './Icon';

const mirrored = { transform: [{ scaleX: -1 }] };
// Decorative icons are hidden from accessibility, which RNTL v14 queries skip unless asked.
const icon = (id: string) => screen.getByTestId(id, { includeHiddenElements: true });

it('never mirrors in LTR', async () => {
  await renderWithProviders(<Icon name="chevron-right" testID="icon" />);
  expect(icon('icon')).not.toHaveStyle(mirrored);
});

it('mirrors direction icons in RTL only', async () => {
  await renderWithProviders(
    <>
      <Icon name="chevron-right" testID="icon.chevron" />
      <Icon name="clock" testID="icon.clock" />
      <Icon name="check" testID="icon.check" />
      <Icon name="send-horizontal" mirror={false} testID="icon.send" />
    </>,
    { language: 'ar' },
  );
  expect(icon('icon.chevron')).toHaveStyle(mirrored);
  expect(icon('icon.clock')).not.toHaveStyle(mirrored);
  expect(icon('icon.check')).not.toHaveStyle(mirrored);
  expect(icon('icon.send')).not.toHaveStyle(mirrored);
});
