// Gradebook student row (C31): an average with its mention, no published mark yet, a ScorePill trailing, a long name.
import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-native';
import { ScorePill } from '../ScorePill';
import { StudentAverageRow } from './StudentAverageRow';

const meta = {
  title: 'Domain/StudentAverageRow',
  component: StudentAverageRow,
  args: { fullName: 'Aya Hassan', average: 17.1, mention: 'excellent', onPress: () => {} },
} satisfies Meta<typeof StudentAverageRow>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithAverage: Story = {};
export const BelowPass: Story = { args: { fullName: 'Nour Bishara', average: 8.2, mention: 'belowPass' } };
export const NoMarkYet: Story = { args: { average: null, mention: null } };
export const WithScorePill: Story = {
  args: { trailing: <ScorePill score={13.5} maxScore={20} />, trailingLabel: '13.5 out of 20' },
};
export const LongName: Story = { args: { fullName: 'Christa-Maria Abou Khalil Gemayel', average: 12.1, mention: 'good' } };
