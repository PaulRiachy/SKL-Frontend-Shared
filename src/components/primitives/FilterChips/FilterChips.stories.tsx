// Blueprint C21 FilterChips: homework filters with counts (scrolls when long).
import React, { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-native';
import { FilterChips } from './FilterChips';

const options = [
  { key: 'all', label: 'All' },
  { key: 'todo', label: 'To do', count: 4 },
  { key: 'missing', label: 'Missing', count: 1 },
  { key: 'submitted', label: 'Submitted' },
  { key: 'returned', label: 'Returned' },
];

function Live() {
  const [value, setValue] = useState('all');
  return <FilterChips options={options} value={value} onChange={setValue} accessibilityLabel="Filter homework" />;
}

const meta = {
  title: 'Primitives/FilterChips',
  component: FilterChips,
  args: { options, value: 'all', onChange: () => {} },
} satisfies Meta<typeof FilterChips>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Homework: Story = { render: () => <Live /> };
