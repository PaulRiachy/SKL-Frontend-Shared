// Blueprint C51 Toast: one at a time, 4 s, announced, action and dismiss.
import React from 'react';
import { act } from 'react';
import { AccessibilityInfo } from 'react-native';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { contrastRatio, palette, space } from '../../../theme';
import { ToastProvider, useToast, useToastInset, type ToastContextValue } from './Toast';

let api: ToastContextValue;
function Grab() {
  api = useToast();
  return null;
}

async function setup() {
  await renderWithProviders(
    <ToastProvider>
      <Grab />
    </ToastProvider>,
  );
}

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

it('shows, announces and hides after 4 s', async () => {
  const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
  await setup();
  await act(async () => api.show({ message: 'Saved', tone: 'success' }));
  expect(screen.getByTestId('toast.message')).toHaveTextContent('Saved');
  expect(announce).toHaveBeenCalledWith('Saved');
  await act(async () => {
    jest.advanceTimersByTime(3999);
  });
  expect(screen.getByTestId('toast')).toBeOnTheScreen();
  await act(async () => {
    jest.advanceTimersByTime(1);
  });
  expect(screen.queryByTestId('toast')).toBeNull();
});

it('a new toast replaces the current one and gets its own 4 s', async () => {
  await setup();
  await act(async () => api.show({ message: 'Saved' }));
  await act(async () => {
    jest.advanceTimersByTime(3000);
  });
  await act(async () => api.show({ message: 'Sent' }));
  expect(screen.getAllByTestId('toast')).toHaveLength(1);
  expect(screen.getByTestId('toast.message')).toHaveTextContent('Sent');
  await act(async () => {
    jest.advanceTimersByTime(3000);
  });
  expect(screen.getByTestId('toast.message')).toHaveTextContent('Sent');
});

it('runs the action and closes; dismiss closes', async () => {
  const undo = jest.fn();
  await setup();
  await act(async () => api.show({ message: 'Deleted', action: { label: 'Undo', onPress: undo } }));
  await fireEvent.press(screen.getByRole('button', { name: 'Undo' }));
  expect(undo).toHaveBeenCalled();
  expect(screen.queryByTestId('toast')).toBeNull();

  await act(async () => api.show({ message: 'Copied' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Dismiss' }));
  expect(screen.queryByTestId('toast')).toBeNull();
});

it.each(['light', 'dark'] as const)('%s: status icons reach 3:1 on the inverse fill', mode => {
  const p = palette[mode];
  for (const c of [p.inverseSuccess, p.inverseDanger, p.inverseInfo]) {
    expect(contrastRatio(c, p.text)).toBeGreaterThanOrEqual(3);
  }
});

it('useToast throws outside the provider', async () => {
  const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
  await expect(renderWithProviders(<Grab />)).rejects.toThrow('useToast must be used inside <ToastProvider>');
  spy.mockRestore();
});

it('useToastInset: the covered height while the toast is up, 0 after (C22)', async () => {
  const seen: number[] = [];
  function Inset() {
    seen.push(useToastInset());
    return null;
  }
  await renderWithProviders(
    <ToastProvider>
      <Grab />
      <Inset />
    </ToastProvider>,
  );
  expect(seen.at(-1)).toBe(0);
  await act(async () => api.show({ message: 'Saved' }));
  await fireEvent(screen.getByTestId('toast'), 'layout', { nativeEvent: { layout: { height: 60 } } });
  expect(seen.at(-1)).toBe(60 + space[4]);
  await act(async () => api.hide());
  expect(seen.at(-1)).toBe(0);
});
