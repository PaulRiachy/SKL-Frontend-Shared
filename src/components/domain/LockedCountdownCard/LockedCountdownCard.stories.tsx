// Blueprint C46 LockedCountdownCard: locked with countdown, reminder set, released.
import type { Meta, StoryObj } from '@storybook/react-native';
import { LockedCountdownCard } from './LockedCountdownCard';

const meta = {
  title: 'Domain/LockedCountdownCard',
  component: LockedCountdownCard,
  args: { title: 'Report card · 1st term 2026–2027', releaseDate: '2026-12-11', daysLeft: 25, onNotify: () => {} },
} satisfies Meta<typeof LockedCountdownCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Locked: Story = {};
export const ReminderSet: Story = { args: { notifySet: true } };
export const Released: Story = { args: { locked: false, daysLeft: 0 } };
