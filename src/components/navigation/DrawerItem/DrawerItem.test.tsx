// Blueprint C10 DrawerItem: active state, badge in the name, destructive variant, CMS icon fallback.
import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { DrawerItem } from './DrawerItem';

it('is a button that reads its badge and reports active', async () => {
  const onPress = jest.fn();
  await renderWithProviders(<DrawerItem icon="calendar" label="Agenda" badge={3} active onPress={onPress} testID="d.agenda" />);
  const row = screen.getByRole('button', { name: 'Agenda, 3 new' });
  expect(row).toBeSelected();
  expect(screen.getByTestId('d.agenda.badge', { includeHiddenElements: true })).toBeTruthy();
  await fireEvent.press(row);
  expect(onPress).toHaveBeenCalled();
});

it('has no badge for 0 and tolerates unknown icons', async () => {
  await renderWithProviders(<DrawerItem icon="unknown" label="Fees" badge={0} onPress={() => {}} testID="d.fees" />, {
    language: 'ar',
  });
  expect(screen.getByRole('button', { name: 'Fees' })).not.toBeSelected();
  expect(screen.queryByTestId('d.fees.badge', { includeHiddenElements: true })).toBeNull();
});

it('caps the badge at 99+', async () => {
  await renderWithProviders(<DrawerItem icon="bell" label="Alerts" badge={120} onPress={() => {}} testID="d" />);
  expect(screen.getByText('99+', { includeHiddenElements: true })).toBeTruthy();
});
