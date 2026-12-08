// Blueprint C11 DrawerSection: with a label, divider only.
import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-native';
import { DrawerItem } from '../DrawerItem';
import { DrawerSection } from './DrawerSection';

const meta = {
  title: 'Navigation/DrawerSection',
  component: DrawerSection,
  args: { label: 'Communication', children: null },
} satisfies Meta<typeof DrawerSection>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithLabel: Story = {
  render: args => (
    <DrawerSection {...args}>
      <DrawerItem icon="message-circle" label="Messages" onPress={() => {}} />
    </DrawerSection>
  ),
};
export const DividerOnly: Story = {
  render: () => (
    <DrawerSection divider>
      <DrawerItem icon="settings" label="Settings" onPress={() => {}} />
    </DrawerSection>
  ),
};
