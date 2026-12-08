// Blueprint C29 StatusBadge: every tone, sizes S / M, the fixed status map.
import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-native';
import { Stack } from '../../../dev/StoryLayout';
import { StatusBadge, statusToneMap, type KnownStatus } from './StatusBadge';

const meta = {
  title: 'Primitives/StatusBadge',
  component: StatusBadge,
  args: { label: 'Late', tone: 'warning', size: 'M' },
} satisfies Meta<typeof StatusBadge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const StatusMap: Story = {
  render: () => (
    <Stack gap={2}>
      {(Object.keys(statusToneMap) as KnownStatus[]).map(status => (
        <Stack key={status} row gap={2}>
          <StatusBadge label={status} tone={statusToneMap[status]} />
          <StatusBadge label={status} tone={statusToneMap[status]} size="S" />
        </Stack>
      ))}
    </Stack>
  ),
};
