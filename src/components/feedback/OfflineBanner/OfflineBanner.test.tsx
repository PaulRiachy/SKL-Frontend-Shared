// Blueprint C50 OfflineBanner: hidden online; offline with the sync time; "Back online" for 2 s; the mock
// `offline` scenario counts as offline.
import React from 'react';
import { act } from 'react';
import NetInfo, { type NetInfoState } from '@react-native-community/netinfo';
import { screen } from '@testing-library/react-native';
import { setMockScenario } from '../../../mocks/scenarios';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { OfflineBanner } from './OfflineBanner';

const addEventListener = NetInfo.addEventListener as jest.Mock;

/** The latest NetInfo listener the banner registered. */
function emit(isConnected: boolean) {
  const calls = addEventListener.mock.calls;
  const listener = calls[calls.length - 1][0] as (s: Partial<NetInfoState>) => void;
  listener({ isConnected, isInternetReachable: isConnected });
}

beforeEach(() => {
  addEventListener.mockClear();
  jest.useFakeTimers();
});
afterEach(() => {
  jest.useRealTimers();
  setMockScenario(null);
});

it('is hidden while online', async () => {
  await renderWithProviders(<OfflineBanner />);
  expect(screen.queryByTestId('offlineBanner')).toBeNull();
});

it('offline with the sync time → back online for 2 s → hidden', async () => {
  // 07:41 UTC = 09:41 in Beirut (winter, UTC+2).
  await renderWithProviders(<OfflineBanner lastSyncedAt="2026-11-16T07:41:00Z" />);
  await act(async () => emit(false));
  expect(screen.getByTestId('offlineBanner')).toHaveAccessibleName("You're offline. Updated at 09:41.");

  await act(async () => emit(true));
  expect(screen.getByTestId('offlineBanner.backOnline')).toHaveAccessibleName('Back online');
  await act(async () => {
    jest.advanceTimersByTime(2000);
  });
  expect(screen.queryByTestId('offlineBanner.backOnline')).toBeNull();
});

it('without a sync time it says the data is saved', async () => {
  await renderWithProviders(<OfflineBanner lastSyncedAt={0} />);
  await act(async () => emit(false));
  expect(screen.getByTestId('offlineBanner')).toHaveAccessibleName("You're offline. Showing saved data.");
});

it('mock offline scenario shows the banner', async () => {
  setMockScenario('offline');
  await renderWithProviders(<OfflineBanner />);
  expect(screen.getByTestId('offlineBanner')).toBeOnTheScreen();
});
