// Blueprint C36 BarChart: four terms (last highlighted), a drop, one term only.
import type { Meta, StoryObj } from '@storybook/react-native';
import { BarChart } from './BarChart';

const meta = {
  title: 'Data display/BarChart',
  component: BarChart,
  args: {
    points: [
      { label: 'EB8 T1', value: 13.6 },
      { label: 'EB8 T2', value: 14.2 },
      { label: 'EB8 T3', value: 14.7 },
      { label: 'EB9 T1', value: 15.6 },
    ],
    delta: 0.9,
  },
} satisfies Meta<typeof BarChart>;

export default meta;
type Story = StoryObj<typeof meta>;

export const FourTerms: Story = {};
export const Drop: Story = { args: { points: [{ label: 'T1', value: 12.4 }, { label: 'T2', value: 9.1 }], delta: -3.3 } };
export const OneTermOnly: Story = { args: { points: [{ label: 'EB9 T1', value: 15.6 }], delta: null } };
