// Blueprint C42 DateBadge: next (accent) and later (outlined).
import type { Meta, StoryObj } from '@storybook/react-native';
import { DateBadge } from './DateBadge';

const meta = { title: 'Domain/DateBadge', component: DateBadge, args: { date: '2026-11-26', variant: 'next' } } satisfies Meta<
  typeof DateBadge
>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Next: Story = {};
export const Later: Story = { args: { date: '2026-12-01', variant: 'later' } };
