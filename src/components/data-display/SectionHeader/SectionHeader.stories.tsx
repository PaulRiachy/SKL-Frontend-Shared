// Blueprint C32 SectionHeader: count, danger tone, hint, action link.
import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-native';
import { Stack } from '../../../dev/StoryLayout';
import { SectionHeader } from './SectionHeader';

const meta = {
  title: 'Data display/SectionHeader',
  component: SectionHeader,
  args: { title: 'Due this week', count: 3 },
} satisfies Meta<typeof SectionHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Variants: Story = {
  render: () => (
    <Stack gap={2}>
      <SectionHeader title="To do" count={4} />
      <SectionHeader title="Missing" count={2} tone="danger" />
      <SectionHeader title="Today" hint="Mon 16 Nov" />
      <SectionHeader title="By subject" action={{ label: 'See all', onPress: () => {} }} />
    </Stack>
  ),
};
