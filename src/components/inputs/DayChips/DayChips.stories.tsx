// Blueprint C23 DayChips: Mon–Fri, today selected, another day selected.
import React, { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-native';
import { DayChips, type DayChipsProps } from './DayChips';

const days = [
  { date: '2026-11-16', label: 'Mon', accessibilityLabel: 'Monday 16 November' },
  { date: '2026-11-17', label: 'Tue', accessibilityLabel: 'Tuesday 17 November' },
  { date: '2026-11-18', label: 'Wed', accessibilityLabel: 'Wednesday 18 November' },
  { date: '2026-11-19', label: 'Thu', accessibilityLabel: 'Thursday 19 November' },
  { date: '2026-11-20', label: 'Fri', accessibilityLabel: 'Friday 20 November' },
];

function Live(props: DayChipsProps) {
  const [value, setValue] = useState(props.value);
  return <DayChips {...props} value={value} onChange={setValue} />;
}

const meta = {
  title: 'Inputs/DayChips',
  component: DayChips,
  args: { days, value: '2026-11-16', today: '2026-11-16', onChange: () => {} },
  render: args => <Live {...args} />,
} satisfies Meta<typeof DayChips>;

export default meta;
type Story = StoryObj<typeof meta>;

export const TodaySelected: Story = {};
export const OtherDaySelected: Story = { args: { value: '2026-11-17' } };
export const NoToday: Story = { args: { today: undefined } };
