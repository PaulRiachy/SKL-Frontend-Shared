// Blueprint C10 DrawerItem: default, active, with badge, destructive.
import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-native';
import { Stack } from '../../../dev/StoryLayout';
import { DrawerItem } from './DrawerItem';

const meta = {
  title: 'Navigation/DrawerItem',
  component: DrawerItem,
  args: { icon: 'clipboard-list', label: 'Homework', onPress: () => {} },
} satisfies Meta<typeof DrawerItem>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};
export const Variants: Story = {
  render: () => (
    <Stack gap={1}>
      <DrawerItem icon="house" label="Home" active onPress={() => {}} />
      <DrawerItem icon="notebook-tabs" label="Agenda" badge={3} onPress={() => {}} />
      <DrawerItem icon="file-text" label="Exam timetable and invigilation duties" onPress={() => {}} />
      <DrawerItem icon="log-out" label="Log out" destructive onPress={() => {}} />
    </Stack>
  ),
};
