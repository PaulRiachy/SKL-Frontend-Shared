// Blueprint C56 AgendaDayCard + signature block: a signed past day, today (later today), upcoming.
import React from 'react';
import { View } from 'react-native';
import type { Meta, StoryObj } from '@storybook/react-native';
import { AgendaDayCard } from './AgendaDayCard';
import { AgendaSignature } from './AgendaSignature';
import { signedDay, todayDay } from './fixtures';
import { SIGNATURE_PNGS } from '../../../mocks/seed/signatures';
import { useTheme } from '../../../theme';

function Stack({ children }: { children: React.ReactNode }) {
  const theme = useTheme();
  return <View style={{ gap: theme.space[3] }}>{children}</View>;
}

const meta = {
  title: 'Domain/AgendaDayCard',
  component: AgendaDayCard,
  args: { day: signedDay, onOpenLesson: () => {}, onOpenHomework: () => {} },
} satisfies Meta<typeof AgendaDayCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const SignedDay: Story = {
  render: args => (
    <Stack>
      <AgendaDayCard {...args} />
      <AgendaSignature status="signed" signature={signedDay.signature ?? undefined} imageUri={SIGNATURE_PNGS[2]} />
    </Stack>
  ),
};
export const Today: Story = {
  args: { day: todayDay },
  render: args => (
    <Stack>
      <AgendaDayCard {...args} />
      <AgendaSignature status="unsigned" />
    </Stack>
  ),
};
export const Upcoming: Story = {
  args: { day: { ...todayDay, date: '2026-11-18', status: 'upcoming', periods: [], homeworkGiven: [] } },
  render: args => (
    <Stack>
      <AgendaDayCard {...args} />
      <AgendaSignature status="upcoming" />
    </Stack>
  ),
};
