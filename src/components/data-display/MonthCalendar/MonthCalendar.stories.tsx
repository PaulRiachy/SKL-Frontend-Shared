// Blueprint C38 MonthCalendar: November 2026 with the prototype's events, a selected day, an empty month.
import React, { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-native';
import { addMonths } from '../../../utils/month';
import { MonthCalendar, type MonthCalendarProps } from './MonthCalendar';

const eventsByDate: MonthCalendarProps['eventsByDate'] = {
  '2026-11-18': ['deadline', 'meeting'],
  '2026-11-20': ['event'],
  '2026-11-22': ['holiday'],
  '2026-11-23': ['deadline'],
  '2026-11-26': ['exam'],
  '2026-11-27': ['exam', 'event', 'holiday', 'meeting'],
};

function Live(props: MonthCalendarProps) {
  const [value, setValue] = useState(props.value);
  const [month, setMonth] = useState(props.month);
  return <MonthCalendar {...props} month={month} value={value} onChange={setValue} onMonthChange={d => setMonth(m => addMonths(m, d))} />;
}

const meta = {
  title: 'Data display/MonthCalendar',
  component: MonthCalendar,
  args: { month: '2026-11', today: '2026-11-16', value: null, eventsByDate, onChange: () => {}, onMonthChange: () => {} },
  render: args => <Live {...args} />,
} satisfies Meta<typeof MonthCalendar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const November: Story = {};
export const DaySelected: Story = { args: { value: '2026-11-18' } };
export const EmptyMonth: Story = { args: { month: '2027-02', eventsByDate: {} } };
