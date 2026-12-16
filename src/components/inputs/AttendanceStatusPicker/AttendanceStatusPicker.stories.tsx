// Blueprint C26 AttendanceStatusPicker: none, each value selected, late with the minutes stepper, disabled.
import React, { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-native';
import type { RollCallStatus } from '../../../api/types/attendance';
import { AttendanceStatusPicker, type AttendanceStatusPickerProps } from './AttendanceStatusPicker';

function Live(props: AttendanceStatusPickerProps) {
  const [value, setValue] = useState<RollCallStatus | null>(props.value);
  const [minutes, setMinutes] = useState(props.minutesLate ?? 5);
  return (
    <AttendanceStatusPicker {...props} value={value} onChange={setValue} minutesLate={minutes} onMinutesLateChange={setMinutes} />
  );
}

const meta = {
  title: 'Inputs/AttendanceStatusPicker',
  component: AttendanceStatusPicker,
  args: { value: null, onChange: () => {}, accessibilityLabel: 'Aya Hassan, attendance' },
  render: args => <Live {...args} />,
} satisfies Meta<typeof AttendanceStatusPicker>;

export default meta;
type Story = StoryObj<typeof meta>;

export const None: Story = {};
export const Present: Story = { args: { value: 'present' } };
export const LateWithMinutes: Story = { args: { value: 'late', minutesLate: 6 } };
export const Absent: Story = { args: { value: 'absent' } };
export const Excused: Story = { args: { value: 'excused' } };
export const Disabled: Story = { args: { value: 'present', disabled: true } };
