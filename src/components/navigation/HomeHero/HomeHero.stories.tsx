// Blueprint C02 HomeHero: student (2 KPIs), teacher (4 KPIs), parent (Switch, no KPIs in the hero), loading.
import { subjectColors } from '../../../theme';
import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-native';
import { Stack } from '../../../dev/StoryLayout';
import { HomeHero } from './HomeHero';

const noop = () => {};

const meta = {
  title: 'Navigation/HomeHero',
  component: HomeHero,
  args: {
    date: 'Monday, 16 November',
    greeting: 'Hi, Omar 👋',
    subtitle: 'EB9 B · Brevet class',
    identity: { initials: 'OH', name: 'Omar Haddad', line2: 'EB9 B · ARZ-S-1041', actionLabel: 'Profile', onAction: noop },
    kpis: [
      { value: '15.4', unit: '/20', label: '1st term average' },
      { value: 3, label: 'Homework due' },
    ],
    onMenu: noop,
    onLanguage: noop,
    languageLabel: 'EN',
    onBell: noop,
    badge: 2,
  },
} satisfies Meta<typeof HomeHero>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Student: Story = {};

export const Teacher: Story = {
  args: {
    greeting: 'Ms. Khoury 👋',
    subtitle: 'Monday, 16 November · 1st term',
    identity: { initials: 'DK', name: 'Ms. Dana Khoury', line2: 'Mathematics · Homeroom EB9 B', actionLabel: 'Profile', onAction: noop },
    kpis: [
      { value: 3, label: 'Classes today' },
      { value: 78, label: 'Students' },
      { value: 28, label: 'To grade' },
      { value: 2, label: 'New messages' },
    ],
  },
};

export const Parent: Story = {
  args: {
    greeting: 'Hello, Mr. Haddad',
    subtitle: undefined,
    identity: {
      initials: 'OH',
      name: 'Omar Haddad',
      line2: 'EB9 B · #ARZ-S-1041',
      actionLabel: 'Switch',
      actionIcon: 'arrow-left-right',
      avatarColor: subjectColors.M,
      onAction: noop,
    },
    kpis: undefined,
  },
};

export const Loading: Story = {
  render: args => (
    <Stack gap={4}>
      <HomeHero {...args} kpis={[]} loading />
    </Stack>
  ),
};
