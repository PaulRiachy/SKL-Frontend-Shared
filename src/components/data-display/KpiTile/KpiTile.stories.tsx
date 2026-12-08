// Blueprint C27 KpiTile: on accent (translucent), on white, pressable, loading.
import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-native';
import { AccentPanel, Stack } from '../../../dev/StoryLayout';
import { KpiTile } from './KpiTile';

const meta = {
  title: 'Data display/KpiTile',
  component: KpiTile,
  args: { value: '15.4', unit: '/20', label: '1st term average' },
} satisfies Meta<typeof KpiTile>;

export default meta;
type Story = StoryObj<typeof meta>;

export const OnAccent: Story = {
  render: args => (
    <AccentPanel>
      <Stack row gap={3}>
        <KpiTile {...args} />
        <KpiTile value={3} label="Homework due" onPress={() => {}} />
      </Stack>
    </AccentPanel>
  ),
};
export const OnWhite: Story = {
  render: () => (
    <Stack row gap={3}>
      <KpiTile tone="surface" value="97%" label="Attendance" />
      <KpiTile tone="surface" value="15.4" unit="/20" label="1st term average" />
    </Stack>
  ),
};
export const Loading: Story = {
  render: () => (
    <Stack gap={3}>
      <AccentPanel>
        <KpiTile label="" loading />
      </AccentPanel>
      <KpiTile tone="surface" label="" loading />
    </Stack>
  ),
};
