// Blueprint C09 DrawerHeader: name + line 2, cedar watermark, optional press (parent → Profile).
import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { DrawerHeader } from './DrawerHeader';

it('reads as a header with the name and line 2', async () => {
  await renderWithProviders(<DrawerHeader initials="OH" name="Omar Haddad" line2="EB9 B · Al-Arz School" />);
  expect(screen.getByRole('header', { name: 'Omar Haddad, EB9 B · Al-Arz School' })).toBeOnTheScreen();
  expect(screen.getByTestId('drawer.header.cedar', { includeHiddenElements: true })).toBeTruthy();
});

it('is a button when it opens the profile', async () => {
  const onPress = jest.fn();
  await renderWithProviders(<DrawerHeader initials="FH" name="Fadi Haddad" onPress={onPress} />, { role: 'parent', language: 'ar' });
  await fireEvent.press(screen.getByRole('button', { name: 'Fadi Haddad' }));
  expect(onPress).toHaveBeenCalled();
});
