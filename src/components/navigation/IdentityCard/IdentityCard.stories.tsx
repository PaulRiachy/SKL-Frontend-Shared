// Blueprint C04 IdentityCard: student (Profile), parent (Switch), teacher, no action. Shown on the accent.
import { subjectColors } from '../../../theme';
import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-native';
import { AccentPanel, Stack } from '../../../dev/StoryLayout';
import { IdentityCard } from './IdentityCard';

const meta = {
  title: 'Navigation/IdentityCard',
  component: IdentityCard,
  args: { initials: 'OH', name: 'Omar Haddad', line2: 'EB9 B · ARZ-S-1041', actionLabel: 'Profile', onAction: () => {} },
  decorators: [Story => <AccentPanel><Stack gap={3}>{Story()}</Stack></AccentPanel>],
} satisfies Meta<typeof IdentityCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Student: Story = {};
export const ParentSwitch: Story = {
  args: { actionLabel: 'Switch', actionIcon: 'arrow-left-right', line2: 'EB9 B · #ARZ-S-1041', avatarColor: subjectColors.Ar },
};
export const NoAction: Story = { args: { actionLabel: undefined, onAction: undefined } };
