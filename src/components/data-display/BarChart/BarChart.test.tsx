// Blueprint C36 BarChart: one a11y summary of every point, delta chip, labels under every bar, one point = no chart.
import React from 'react';
import { screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { BarChart } from './BarChart';

const points = [
  { label: 'EB8 T3', value: 14.7 },
  { label: 'EB9 T1', value: 15.6 },
];

it('reads every point and the delta; the last bar is the highlighted one', async () => {
  await renderWithProviders(<BarChart points={points} delta={0.9} testID="c" />);
  expect(screen.getByLabelText('Progress. +0.9 since last term. EB8 T3 14.7, EB9 T1 15.6')).toBeOnTheScreen();
  expect(screen.getByText('14.7')).toBeOnTheScreen();
  const style = (id: string) => Object.assign({}, ...[screen.getByTestId(id).props.style].flat());
  expect(style('c.bar.0').opacity).toBeLessThan(1);
  expect(style('c.bar.1').opacity ?? 1).toBe(1);
  expect(style('c.bar.1').height).toBeGreaterThan(style('c.bar.0').height);
});

it('one term only: a note, no bars, no delta', async () => {
  await renderWithProviders(<BarChart points={[points[1]]} delta={null} testID="c" />);
  expect(screen.getByTestId('c.single')).toBeOnTheScreen();
  expect(screen.queryByTestId('c.bar.0')).toBeNull();
  expect(screen.queryByTestId('c.delta')).toBeNull();
});
