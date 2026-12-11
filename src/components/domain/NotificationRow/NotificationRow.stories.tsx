// Blueprint C61 NotificationRow: unread, read, parent (child chip), every type icon.
import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-native';
import type { NotificationItem, NotificationType } from '../../../api/types/notifications';
import { Stack } from '../../../dev/StoryLayout';
import { NotificationRow } from './NotificationRow';

const NOW = new Date('2026-11-16T07:41:00Z');
const item: NotificationItem = {
  id: 'ntf-1',
  type: 'grade',
  title: 'New grade posted',
  text: 'Mathematics · Quiz — Radicals · 18/20',
  studentFirstName: 'Omar',
  target: { screen: 'Grades', params: null },
  read: false,
  at: '2026-11-16T07:21:00Z',
  studentId: null,
};

const meta = {
  title: 'Domain/NotificationRow',
  component: NotificationRow,
  args: { notification: item, now: NOW, onPress: () => {} },
} satisfies Meta<typeof NotificationRow>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Unread: Story = {};
export const Read: Story = { args: { notification: { ...item, read: true, at: '2026-11-15T09:00:00Z' } } };
export const ParentChild: Story = { args: { showChild: true } };

const TYPES: NotificationType[] = ['grade', 'homework', 'agenda', 'material', 'exam', 'attendance', 'conduct', 'message', 'school', 'fee'];
export const AllTypes: Story = {
  render: args => (
    <Stack>
      {TYPES.map((type, i) => (
        <NotificationRow key={type} {...args} notification={{ ...item, id: type, type, title: type, read: i % 2 === 1 }} />
      ))}
    </Stack>
  ),
};
