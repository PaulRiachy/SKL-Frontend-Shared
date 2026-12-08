// Blueprint C27 KpiTile: value + unit + label read as one, pressable variant, surface tone, delayed bones.
import React from 'react';
import { act } from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { KpiTile } from './KpiTile';

it('reads label and value as one element', async () => {
  await renderWithProviders(<KpiTile value="15.4" unit="/20" label="1st term average" testID="k" />);
  expect(screen.getByLabelText('1st term average: 15.4/20')).toBeOnTheScreen();
  expect(screen.getByText('1st term average')).toBeOnTheScreen();
});

it('is a button when it has onPress', async () => {
  const onPress = jest.fn();
  await renderWithProviders(<KpiTile value={3} label="Homework due" onPress={onPress} tone="surface" />);
  await fireEvent.press(screen.getByRole('button', { name: 'Homework due: 3' }));
  expect(onPress).toHaveBeenCalled();
});

it('shows a dash when the value is missing', async () => {
  await renderWithProviders(<KpiTile label="Attendance" />);
  expect(screen.getByText('—')).toBeOnTheScreen();
});

describe('loading', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('is a busy progressbar and draws bones only after 300 ms', async () => {
    await renderWithProviders(<KpiTile label="Average" loading testID="k" />);
    const tile = screen.getByTestId('k');
    expect(tile).toBeBusy();
    expect(tile.children).toHaveLength(0);
    await act(async () => {
      jest.advanceTimersByTime(300);
    });
    expect(screen.getByTestId('k').children.length).toBeGreaterThan(0);
  });
});
