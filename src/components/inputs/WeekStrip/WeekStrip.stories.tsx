// Blueprint C24 WeekStrip: this week (today unsigned, rest upcoming), a past week (4 signed, Fri unsigned).
import React, { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-native';
import { WeekStrip, type WeekStripProps } from './WeekStrip';

function Live(props: WeekStripProps) {
  const [value, setValue] = useState(props.value);
  return <WeekStrip {...props} value={value} onChange={setValue} />;
}

const meta = {
  title: 'Inputs/WeekStrip',
  component: WeekStrip,
  args: {
    weekOf: '2026-11-16',
    value: '2026-11-16',
    today: '2026-11-16',
    statusByDate: {
      '2026-11-16': 'unsigned',
      '2026-11-17': 'upcoming',
      '2026-11-18': 'upcoming',
      '2026-11-19': 'upcoming',
      '2026-11-20': 'upcoming',
    },
    onChange: () => {},
    onPrevWeek: () => {},
    onNextWeek: () => {},
  },
  render: args => <Live {...args} />,
} satisfies Meta<typeof WeekStrip>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ThisWeek: Story = {};
export const PastWeek: Story = {
  args: {
    weekOf: '2026-11-09',
    value: '2026-11-10',
    statusByDate: {
      '2026-11-09': 'signed',
      '2026-11-10': 'signed',
      '2026-11-11': 'signed',
      '2026-11-12': 'signed',
      '2026-11-13': 'unsigned',
    },
  },
};
export const NoNextWeek: Story = { args: { onNextWeek: undefined, legend: false } };
