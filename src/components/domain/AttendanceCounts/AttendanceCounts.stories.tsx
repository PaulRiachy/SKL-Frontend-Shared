// Blueprint C65 AttendanceCounts: the prototype term (31 present, 1 late, 0 absent, 1 excused).
import type { Meta, StoryObj } from '@storybook/react-native';
import { AttendanceCounts } from './AttendanceCounts';

const meta = {
  title: 'Domain/AttendanceCounts',
  component: AttendanceCounts,
  args: { counts: { present: 31, late: 1, absent: 0, excused: 1 } },
} satisfies Meta<typeof AttendanceCounts>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Term: Story = {};
export const WithAbsences: Story = { args: { counts: { present: 25, late: 3, absent: 4, excused: 1 } } };
