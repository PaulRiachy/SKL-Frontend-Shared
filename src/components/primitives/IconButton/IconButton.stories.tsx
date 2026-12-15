// Blueprint C03 IconButton: outline, translucent on accent, pill with label, badges (1, 9, 99+), disabled.
import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-native';
import { AccentPanel, Stack } from '../../../dev/StoryLayout';
import { IconButton } from './IconButton';

const meta = {
  title: 'Primitives/IconButton',
  component: IconButton,
  args: { icon: 'bell', accessibilityLabel: 'Notifications', badge: 3, variant: 'outline', onPress: () => {} },
} satisfies Meta<typeof IconButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Variants: Story = {
  render: () => (
    <Stack gap={4}>
      <Stack row gap={3}>
        <IconButton icon="menu" accessibilityLabel="Menu" onPress={() => {}} />
        <IconButton icon="bell" badge={1} accessibilityLabel="Notifications" onPress={() => {}} />
        <IconButton icon="bell" badge={120} accessibilityLabel="Notifications" onPress={() => {}} />
        <IconButton icon="search" disabled accessibilityLabel="Search" onPress={() => {}} />
      </Stack>
      <Stack row gap={3}>
        <IconButton variant="soft" tone="success" icon="phone" accessibilityLabel="Call" onPress={() => {}} />
        <IconButton variant="plain" tone="danger" icon="x" accessibilityLabel="Remove" onPress={() => {}} />
        <IconButton variant="soft" icon="plus" accessibilityLabel="Add" onPress={() => {}} />
      </Stack>
      <AccentPanel>
        <IconButton variant="translucent" icon="menu" accessibilityLabel="Menu" onPress={() => {}} />
        <IconButton variant="translucent" icon="bell" badge={9} accessibilityLabel="Notifications" onPress={() => {}} />
        <IconButton variant="translucent" icon="book" label="EN" accessibilityLabel="Language" onPress={() => {}} />
      </AccentPanel>
    </Stack>
  ),
};
