// Decorative cedar watermark (C02/C09): hidden from screen readers, ≤ 10 % opacity, end-anchored.
import React from 'react';
import { screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { layout } from '../../../theme';
import { CedarMark } from './CedarMark';

it('is hidden from accessibility and capped at 10 % opacity', async () => {
  await renderWithProviders(<CedarMark />);
  expect(screen.queryByTestId('cedarMark')).toBeNull();
  const mark = screen.getByTestId('cedarMark', { includeHiddenElements: true });
  expect(mark).toHaveStyle({ opacity: layout.watermark.opacity, end: layout.watermark.offsetEnd });
  expect(layout.watermark.opacity).toBeLessThanOrEqual(0.1);
});

it('scales its offsets with the size (drawer header)', async () => {
  const size = layout.watermark.drawerSize;
  await renderWithProviders(<CedarMark size={size} testID="m" />, { language: 'ar' });
  const scale = size / layout.watermark.size;
  expect(screen.getByTestId('m', { includeHiddenElements: true })).toHaveStyle({
    width: size,
    bottom: layout.watermark.offsetBottom * scale,
  });
});
