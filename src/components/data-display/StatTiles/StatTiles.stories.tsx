// Blueprint C28 StatTiles: homework counters (Missing in red), loading.
import type { Meta, StoryObj } from '@storybook/react-native';
import { StatTiles } from './StatTiles';

const meta = {
  title: 'Data display/StatTiles',
  component: StatTiles,
  args: {
    items: [
      { key: 'todo', value: 4, label: 'To do' },
      { key: 'missing', value: 1, label: 'Missing', tone: 'danger' },
      { key: 'submitted', value: 6, label: 'Submitted' },
      { key: 'marked', value: 12, label: 'Marked' },
    ],
  },
} satisfies Meta<typeof StatTiles>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Homework: Story = {};
export const Loading: Story = { args: { items: [], loading: true } };
export const Centered: Story = {
  args: {
    centered: true,
    items: [
      { key: 'average', value: '13.9/20', label: 'Class avg' },
      { key: 'attendance', value: '96%', label: 'Attendance' },
      { key: 'assignments', value: 4, label: 'Assignments' },
    ],
  },
};
