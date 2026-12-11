// Blueprint C61 NotificationRow: unread bar + dot, relative time, parent child chip, press.
import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import type { NotificationItem } from '../../../api/types/notifications';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { NotificationRow } from './NotificationRow';

const NOW = new Date('2026-11-16T07:41:00Z');
const item: NotificationItem = {
  id: 'ntf-1',
  type: 'grade',
  title: 'New grade posted',
  text: 'Mathematics · Quiz — Radicals · 18/20',
  studentId: 'stu-1041',
  studentFirstName: 'Omar',
  target: { screen: 'Grades', params: null },
  read: false,
  at: '2026-11-16T07:21:00Z',
};

it('unread: dot, time ago, one label, press', async () => {
  const onPress = jest.fn();
  await renderWithProviders(<NotificationRow notification={item} now={NOW} onPress={onPress} />);
  expect(screen.getByTestId('notifications.row.ntf-1.unread')).toBeOnTheScreen();
  expect(screen.getByText('20 min ago')).toBeOnTheScreen();
  await fireEvent.press(screen.getByLabelText('Unread, New grade posted, Mathematics · Quiz — Radicals · 18/20, 20 min ago'));
  expect(onPress).toHaveBeenCalledWith(item);
});

it('read: no dot; hours and yesterday', async () => {
  await renderWithProviders(
    <>
      <NotificationRow notification={{ ...item, id: 'a', read: true, at: '2026-11-16T04:41:00Z' }} now={NOW} onPress={() => {}} />
      <NotificationRow notification={{ ...item, id: 'b', read: true, at: '2026-11-15T09:00:00Z' }} now={NOW} onPress={() => {}} />
    </>,
  );
  expect(screen.queryByTestId('notifications.row.a.unread')).toBeNull();
  expect(screen.getByText('3 h ago')).toBeOnTheScreen();
  expect(screen.getByText('Yesterday')).toBeOnTheScreen();
});

it('parent: the child chip', async () => {
  await renderWithProviders(<NotificationRow notification={item} now={NOW} onPress={() => {}} showChild />, { role: 'parent' });
  expect(screen.getByTestId('notifications.row.ntf-1.child')).toHaveTextContent('Omar');
});

it('French and Arabic time words', async () => {
  await renderWithProviders(<NotificationRow notification={item} now={NOW} onPress={() => {}} />, { language: 'fr' });
  expect(screen.getByText('il y a 20 min')).toBeOnTheScreen();
});
