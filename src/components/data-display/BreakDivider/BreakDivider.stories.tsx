// Blueprint C41 BreakDivider: break and lunch break.
import type { Meta, StoryObj } from '@storybook/react-native';
import { BreakDivider } from './BreakDivider';

const meta = {
  title: 'Data display/BreakDivider',
  component: BreakDivider,
  args: { time: '10:20', label: 'Break' },
} satisfies Meta<typeof BreakDivider>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Break: Story = {};
export const Lunch: Story = { args: { time: '12:20', label: 'Lunch break' } };
