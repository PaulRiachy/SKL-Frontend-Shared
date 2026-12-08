// Blueprint C08 DrawerMenu: CMS groups with labels or dividers, active item, loading and error states.
import React from 'react';
import { act } from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { Text } from '../../primitives/Text';
import { DrawerMenu, type DrawerMenuGroup } from './DrawerMenu';

const groups: DrawerMenuGroup[] = [
  { key: 'main', items: [{ key: 'home', icon: 'house', label: 'Home' }] },
  { key: 'academics', label: 'Academics', items: [{ key: 'agenda', icon: 'calendar', label: 'Agenda', badge: 2 }] },
  { key: 'account', items: [{ key: 'settings', icon: 'settings', label: 'Settings' }] },
];

it('renders groups: label as header, unlabelled later group as divider', async () => {
  const onSelect = jest.fn();
  await renderWithProviders(
    <DrawerMenu header={<Text>Header</Text>} footer={<Text>Footer</Text>} groups={groups} activeKey="home" onSelect={onSelect} />,
  );
  expect(screen.getByRole('header', { name: 'Academics' })).toBeOnTheScreen();
  expect(screen.queryByTestId('drawer.group.main.divider')).toBeNull();
  expect(screen.getByTestId('drawer.group.account.divider')).toBeOnTheScreen();
  expect(screen.getByTestId('drawer.item.home')).toBeSelected();
  expect(screen.getByTestId('drawer.badge.agenda', { includeHiddenElements: true })).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Agenda, 2 new' }));
  expect(onSelect).toHaveBeenCalledWith('agenda');
  expect(screen.getByText('Header')).toBeOnTheScreen();
  expect(screen.getByText('Footer')).toBeOnTheScreen();
});

it('shows the error with a retry', async () => {
  const onRetry = jest.fn();
  await renderWithProviders(<DrawerMenu groups={[]} onSelect={() => {}} error onRetry={onRetry} />, { language: 'ar' });
  await fireEvent.press(screen.getByTestId('drawer.retry'));
  expect(onRetry).toHaveBeenCalled();
});

describe('loading', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('shows skeleton rows only after 300 ms', async () => {
    await renderWithProviders(<DrawerMenu groups={[]} onSelect={() => {}} loading />);
    expect(screen.queryAllByTestId('drawer.skeleton')).toHaveLength(0);
    await act(async () => {
      jest.advanceTimersByTime(300);
    });
    expect(screen.getAllByTestId('drawer.skeleton', { includeHiddenElements: true }).length).toBeGreaterThan(0);
  });
});
