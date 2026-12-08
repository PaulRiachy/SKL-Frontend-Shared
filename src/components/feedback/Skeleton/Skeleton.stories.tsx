// Blueprint C47 Skeleton: list, card, tiles, text (static with reduce motion).
import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-native';
import { Stack } from '../../../dev/StoryLayout';
import { Skeleton } from './Skeleton';

const meta = {
  title: 'Feedback/Skeleton',
  component: Skeleton,
  args: { variant: 'list', count: 3 },
} satisfies Meta<typeof Skeleton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Variants: Story = {
  render: () => (
    <Stack gap={6}>
      <Skeleton variant="tiles" count={4} />
      <Skeleton variant="list" count={2} />
      <Skeleton variant="card" count={1} />
      <Skeleton variant="text" count={3} />
    </Stack>
  ),
};
