// Blueprint C18 Toggle: optimistic flip, flip back + onError when the save fails, saving state, haptics.
import React from 'react';
import { act } from 'react';
import HapticFeedback from 'react-native-haptic-feedback';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { Toggle } from './Toggle';

const trigger = HapticFeedback.trigger as jest.Mock;
beforeEach(() => trigger.mockClear());

function deferred() {
  let resolve!: () => void;
  let reject!: (e: unknown) => void;
  const promise = new Promise<void>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

it('flips at once with a light haptic (sync onChange)', async () => {
  const onChange = jest.fn();
  await renderWithProviders(<Toggle value={false} onChange={onChange} accessibilityLabel="Homework alerts" />);
  const sw = screen.getByRole('switch', { name: 'Homework alerts' });
  await fireEvent.press(sw);
  expect(onChange).toHaveBeenCalledWith(true);
  expect(sw).toBeChecked();
  expect(trigger).toHaveBeenCalledWith('impactLight', expect.anything());
});

it('is busy while saving and stays on when the save succeeds', async () => {
  const d = deferred();
  await renderWithProviders(<Toggle value={false} onChange={() => d.promise} accessibilityLabel="Face ID" />);
  const sw = screen.getByRole('switch', { name: 'Face ID' });
  await fireEvent.press(sw);
  expect(sw).toBeChecked();
  expect(sw).toBeBusy();
  await act(async () => d.resolve());
  expect(sw).toBeChecked();
  expect(sw).not.toBeBusy();
});

it('flips back, error haptic and onError when the save fails', async () => {
  const d = deferred();
  const onError = jest.fn();
  await renderWithProviders(<Toggle value onChange={() => d.promise} onError={onError} accessibilityLabel="News" />);
  const sw = screen.getByRole('switch', { name: 'News' });
  await fireEvent.press(sw);
  expect(sw).not.toBeChecked();
  const err = new Error('500');
  await act(async () => d.reject(err));
  expect(sw).toBeChecked();
  expect(onError).toHaveBeenCalledWith(err);
  expect(trigger).toHaveBeenCalledWith('notificationError', expect.anything());
});

it('follows a new value from the parent and respects disabled', async () => {
  const onChange = jest.fn();
  const { rerender } = await renderWithProviders(<Toggle value={false} disabled onChange={onChange} accessibilityLabel="X" />);
  await fireEvent.press(screen.getByRole('switch', { name: 'X' }));
  expect(onChange).not.toHaveBeenCalled();
  await rerender(<Toggle value disabled onChange={onChange} accessibilityLabel="X" />);
  expect(screen.getByRole('switch', { name: 'X' })).toBeChecked();
});
