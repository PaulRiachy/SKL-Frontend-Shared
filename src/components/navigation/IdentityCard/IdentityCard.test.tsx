// Blueprint C04 IdentityCard: one button with the name and line 2, the action as its hint.
import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { IdentityCard } from './IdentityCard';

it('is a button named after the person, hinting the action', async () => {
  const onAction = jest.fn();
  await renderWithProviders(
    <IdentityCard initials="OH" name="Omar Haddad" line2="EB9 B · ARZ-S-1041" actionLabel="Profile" onAction={onAction} />,
  );
  const card = screen.getByRole('button', { name: 'Omar Haddad, EB9 B · ARZ-S-1041' });
  expect(card).toHaveProp('accessibilityHint', 'Profile');
  expect(screen.getByText('Profile')).toBeOnTheScreen();
  await fireEvent.press(card);
  expect(onAction).toHaveBeenCalled();
});

it('without an action it is not a button and shows no pill', async () => {
  await renderWithProviders(<IdentityCard initials="DK" name="Dana Khoury" />, { language: 'ar' });
  expect(screen.queryByRole('button')).toBeNull();
  expect(screen.getByLabelText('Dana Khoury')).toBeOnTheScreen();
});

it('hides the initials from screen readers', async () => {
  await renderWithProviders(<IdentityCard initials="OH" name="Omar Haddad" />);
  expect(screen.queryByText('OH')).toBeNull();
  expect(screen.getByText('OH', { includeHiddenElements: true })).toBeTruthy();
});
