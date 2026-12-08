// CONVENTIONS loading rule: nothing for 300 ms, then the skeleton.
import { act } from 'react';
import { renderHook } from '@testing-library/react-native';
import { useDelayedFlag } from '../useDelayedFlag';

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

it('turns true only after the delay, and false at once', async () => {
  const { result, rerender } = await renderHook(({ flag }: { flag: boolean }) => useDelayedFlag(flag), {
    initialProps: { flag: true },
  });
  expect(result.current).toBe(false);
  await act(async () => {
    jest.advanceTimersByTime(299);
  });
  expect(result.current).toBe(false);
  await act(async () => {
    jest.advanceTimersByTime(1);
  });
  expect(result.current).toBe(true);
  await rerender({ flag: false });
  expect(result.current).toBe(false);
});

it('never shows when the flag drops before the delay', async () => {
  const { result, rerender } = await renderHook(({ flag }: { flag: boolean }) => useDelayedFlag(flag), {
    initialProps: { flag: true },
  });
  await act(async () => {
    jest.advanceTimersByTime(200);
  });
  await rerender({ flag: false });
  await act(async () => {
    jest.advanceTimersByTime(500);
  });
  expect(result.current).toBe(false);
});
