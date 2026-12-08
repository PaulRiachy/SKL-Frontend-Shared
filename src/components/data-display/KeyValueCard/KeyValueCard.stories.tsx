// Blueprint C44 KeyValueCard: value rows and a badge row.
import type { Meta, StoryObj } from '@storybook/react-native';
import { KeyValueCard } from './KeyValueCard';

const meta = {
  title: 'Data display/KeyValueCard',
  component: KeyValueCard,
  args: {
    rows: [
      { key: 'subject', label: 'Subject', value: 'Mathematics' },
      { key: 'due', label: 'Due', value: 'Thu 19 Nov · 08:00', tabular: true },
      { key: 'amount', label: 'Amount', value: '$450.00', tabular: true },
      { key: 'status', label: 'Status', badge: { label: 'To do', tone: 'info' } },
    ],
  },
} satisfies Meta<typeof KeyValueCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};
