// Blueprint C28 StatTiles: one element per tile, tone colours the value, loading.
import React from 'react';
import { act } from 'react';
import { screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { palette } from '../../../theme';
import { StatTiles } from './StatTiles';

it('reads each tile as label: value and colours a toned value', async () => {
  await renderWithProviders(
    <StatTiles
      items={[
        { key: 'todo', value: 3, label: 'To do' },
        { key: 'missing', value: 1, label: 'Missing', tone: 'danger' },
      ]}
    />,
  );
  expect(screen.getByLabelText('To do: 3')).toBeOnTheScreen();
  expect(screen.getByLabelText('Missing: 1')).toBeOnTheScreen();
  expect(screen.getByText('1')).toHaveStyle({ color: palette.light.dangerOn });
});

describe('loading', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('is busy and draws bones after 300 ms', async () => {
    await renderWithProviders(<StatTiles items={[]} loading />, { language: 'ar' });
    expect(screen.getByTestId('statTiles.loading')).toBeBusy();
    await act(async () => {
      jest.advanceTimersByTime(300);
    });
    expect(screen.getByTestId('statTiles.loading').children).toHaveLength(4);
  });
});
