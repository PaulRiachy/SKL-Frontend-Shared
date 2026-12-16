// Blueprint C67 RollCallRow: default (not marked), changed, saved, late with minutes, a long name.
import React, { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-native';
import type { RollCallStatus } from '../../../api/types/attendance';
import { RollCallRow, type RollCallRowProps } from './RollCallRow';

function Live(props: RollCallRowProps) {
  const [value, setValue] = useState<RollCallStatus | null>(props.value);
  const [minutes, setMinutes] = useState(props.minutesLate ?? 5);
  return <RollCallRow {...props} value={value} onChange={setValue} minutesLate={minutes} onMinutesLateChange={setMinutes} />;
}

const meta = {
  title: 'Domain/RollCallRow',
  component: RollCallRow,
  args: { student: { studentId: 'stu-301', fullName: 'Aya Hassan', rollNumber: 1 }, value: null, onChange: () => {} },
  render: args => <Live {...args} />,
} satisfies Meta<typeof RollCallRow>;

export default meta;
type Story = StoryObj<typeof meta>;

export const NotMarked: Story = {};
export const Changed: Story = { args: { value: 'absent', state: 'changed' } };
export const Saved: Story = { args: { value: 'present', state: 'saved' } };
export const LateWithMinutes: Story = { args: { value: 'late', minutesLate: 6, state: 'changed' } };
export const LongName: Story = {
  args: { student: { studentId: 'stu-399', fullName: 'Christa-Maria Abou Khalil Gemayel', rollNumber: 28 }, value: 'present' },
};
