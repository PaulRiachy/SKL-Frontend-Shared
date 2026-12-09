// Blueprint C37 ProgressRow: with value and mention, not counted (PE), no mark yet.
import type { Meta, StoryObj } from '@storybook/react-native';
import { ProgressRow } from './ProgressRow';

const meta = {
  title: 'Data display/ProgressRow',
  component: ProgressRow,
  args: { code: 'M', title: 'Mathematics', meta: '3 marks', value: 17.9, mention: 'excellent', onPress: () => {} },
} satisfies Meta<typeof ProgressRow>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Warning: Story = { args: { code: 'Fr', title: 'French', meta: '2 marks', value: 10.5, mention: 'pass' } };
export const NotCounted: Story = { args: { code: 'PE', title: 'Physical Education', meta: 'Not counted', value: 16, mention: 'excellent' } };
export const NoMarkYet: Story = { args: { code: 'Hi', title: 'History', meta: '0 marks', value: null, mention: null } };
