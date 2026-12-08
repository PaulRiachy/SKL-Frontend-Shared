// Blueprint C12 DrawerFooter: Log out confirms first; only "Log out" in the dialog signs out.
import React from 'react';
import { Alert } from 'react-native';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { DrawerFooter } from './DrawerFooter';

afterEach(() => jest.restoreAllMocks());

it('asks for confirmation, then logs out', async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  const onLogout = jest.fn();
  await renderWithProviders(<DrawerFooter onLogout={onLogout} />);
  await fireEvent.press(screen.getByRole('button', { name: 'Log out' }));
  expect(onLogout).not.toHaveBeenCalled();
  const buttons = alert.mock.calls[0][2] ?? [];
  expect(buttons.map(b => b.style)).toEqual(['cancel', 'destructive']);
  buttons[1].onPress?.();
  expect(onLogout).toHaveBeenCalledTimes(1);
});

it('can skip the confirmation', async () => {
  const onLogout = jest.fn();
  await renderWithProviders(<DrawerFooter onLogout={onLogout} confirm={false} />, { language: 'fr' });
  await fireEvent.press(screen.getByTestId('drawer.logout'));
  expect(onLogout).toHaveBeenCalled();
});
