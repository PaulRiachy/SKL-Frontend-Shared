// Score entry pill (C31): good, warning and low marks on their tones, not marked, absent, a /40 score.
import type { Meta, StoryObj } from '@storybook/react-native';
import { ScorePill } from './ScorePill';

const meta = {
  title: 'Domain/ScorePill',
  component: ScorePill,
  args: { score: 17.5, maxScore: 20 },
} satisfies Meta<typeof ScorePill>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Good: Story = {};
export const Warning: Story = { args: { score: 11 } };
export const Low: Story = { args: { score: 8 } };
export const NotMarked: Story = { args: { score: null } };
export const Absent: Story = { args: { score: null, isAbsent: true } };
export const OutOf40: Story = { args: { score: 35, maxScore: 40 } };
