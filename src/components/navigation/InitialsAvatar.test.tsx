// InitialsAvatar: initials helpers and the decorative render.
import React from 'react';
import { screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../test-utils/renderWithProviders';
import { InitialsAvatar, initialsOf, personInitials } from './InitialsAvatar';

it('takes the first and last initial', () => {
  expect(initialsOf('Omar Haddad')).toBe('OH');
  expect(initialsOf('Omar')).toBe('O');
  expect(initialsOf('  ')).toBe('');
});

it('drops the title', () => {
  expect(personInitials('Mrs. Rania Haddad')).toBe('RH');
  expect(personInitials('Dr Rania Haddad')).toBe('RH');
});

it('shows the initials, hidden from screen readers', async () => {
  await renderWithProviders(<InitialsAvatar initials="OH" />);
  expect(screen.getByText('OH', { includeHiddenElements: true })).toBeOnTheScreen();
  expect(screen.queryByText('OH')).toBeNull();
});
