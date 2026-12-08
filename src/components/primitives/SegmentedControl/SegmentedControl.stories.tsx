// Blueprint C22 SegmentedControl: 2 segments (exams), 3 segments (materials).
import React, { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-native';
import { Stack } from '../../../dev/StoryLayout';
import { SegmentedControl, type Segment } from './SegmentedControl';

function Live({ segments }: { segments: Segment[] }) {
  const [value, setValue] = useState(segments[0].key);
  return <SegmentedControl segments={segments} value={value} onChange={setValue} />;
}

const two = [
  { key: 'day', label: 'Day by day' },
  { key: 'done', label: 'Completed' },
];
const three = [
  { key: 'lesson', label: 'By lesson' },
  { key: 'revision', label: 'Revision' },
  { key: 'textbooks', label: 'Textbooks' },
];

const meta = {
  title: 'Primitives/SegmentedControl',
  component: SegmentedControl,
  args: { segments: two, value: 'day', onChange: () => {} },
} satisfies Meta<typeof SegmentedControl>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Variants: Story = {
  render: () => (
    <Stack gap={4}>
      <Live segments={two} />
      <Live segments={three} />
    </Stack>
  ),
};
