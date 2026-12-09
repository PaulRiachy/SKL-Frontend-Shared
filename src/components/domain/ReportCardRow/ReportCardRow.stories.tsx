// Blueprint C54 ReportCardRow: student (no rank), parent (rank + acknowledged).
import type { Meta, StoryObj } from '@storybook/react-native';
import { ReportCardRow } from './ReportCardRow';

const meta = {
  title: 'Domain/ReportCardRow',
  component: ReportCardRow,
  args: { term: '3rd term', year: '2025–2026', average: 14.7, mention: 'veryGood', conduct: 'veryGood', onPress: () => {} },
} satisfies Meta<typeof ReportCardRow>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Student: Story = {};
export const ParentAcknowledged: Story = { args: { rank: 7, classSize: 27, acknowledged: true, term: '2nd term', average: 14.2, conduct: 'good' } };
