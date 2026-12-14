// Blueprint C25 SlotGrid: all states, a picked slot, nothing booked yet, disabled.
import React, { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-native';
import type { MeetingSlot } from '../../../api/types/meetings';
import { SlotGrid, type SlotGridProps } from './SlotGrid';

const slots: MeetingSlot[] = [
  { time: '15:00', status: 'available' },
  { time: '15:10', status: 'clash' },
  { time: '15:20', status: 'mine' },
  { time: '15:30', status: 'taken' },
  { time: '15:40', status: 'available' },
  { time: '15:50', status: 'available' },
];

function Live(props: SlotGridProps) {
  const [value, setValue] = useState(props.value);
  return <SlotGrid {...props} value={value} onSelect={setValue} />;
}

const meta = {
  title: 'Inputs/SlotGrid',
  component: SlotGrid,
  args: { slots, onSelect: () => {} },
  render: args => <Live {...args} />,
} satisfies Meta<typeof SlotGrid>;

export default meta;
type Story = StoryObj<typeof meta>;

export const AllStates: Story = {};
export const Picked: Story = { args: { value: '15:40' } };
export const NothingBooked: Story = { args: { slots: slots.map(s => ({ ...s, status: s.status === 'mine' ? 'available' : s.status })) } };
export const Disabled: Story = { args: { disabled: true } };
