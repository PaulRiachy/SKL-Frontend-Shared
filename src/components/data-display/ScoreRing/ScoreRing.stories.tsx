// Blueprint C35 ScoreRing: grades hero, rank shown, rank hidden (setting off), no mark yet, small.
import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-native';
import { StatusBadge } from '../../primitives/StatusBadge';
import { ScoreRing } from './ScoreRing';

const meta = {
  title: 'Data display/ScoreRing',
  component: ScoreRing,
  args: { value: 15.6, mention: 'veryGood', chips: <StatusBadge label="8 subjects" tone="neutral" size="S" /> },
} satisfies Meta<typeof ScoreRing>;

export default meta;
type Story = StoryObj<typeof meta>;

export const RankHidden: Story = {};
export const WithRank: Story = { args: { rank: 4, classSize: 28 } };
export const NoMarkYet: Story = { args: { value: null, mention: null, chips: undefined } };
export const Small: Story = { args: { size: 'S', value: 14.7, rank: 6, classSize: 27, chips: undefined } };
