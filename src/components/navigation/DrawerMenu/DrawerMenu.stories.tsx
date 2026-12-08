// Blueprint C08–C12 drawer: header, labelled groups, divider group, badges, active item, footer; loading, error.
import React, { useState } from 'react';
import { View } from 'react-native';
import type { Meta, StoryObj } from '@storybook/react-native';
import { useTheme } from '../../../theme';
import { DrawerFooter } from '../DrawerFooter';
import { DrawerHeader } from '../DrawerHeader';
import { DrawerMenu, type DrawerMenuGroup } from './DrawerMenu';

const groups: DrawerMenuGroup[] = [
  { key: 'main', items: [{ key: 'home', icon: 'house', label: 'Home' }] },
  {
    key: 'academics',
    label: 'Academics',
    items: [
      { key: 'agenda', icon: 'notebook-tabs', label: 'Agenda', badge: 3 },
      { key: 'homework', icon: 'clipboard-list', label: 'Homework' },
      { key: 'grades', icon: 'chart-column', label: 'Grades' },
    ],
  },
  {
    key: 'communication',
    label: 'Communication',
    items: [
      { key: 'messages', icon: 'message-circle', label: 'Messages', badge: 1 },
      { key: 'notifications', icon: 'bell', label: 'Notifications', badge: 120 },
    ],
  },
  {
    key: 'account',
    items: [
      { key: 'settings', icon: 'settings', label: 'Settings' },
      { key: 'help', icon: 'circle-help', label: 'Help & support' },
    ],
  },
];

function Panel(props: { loading?: boolean; error?: boolean; empty?: boolean }) {
  const theme = useTheme();
  const [active, setActive] = useState('home');
  return (
    <View style={{ height: theme.layout.skeleton.card * 6, maxWidth: theme.layout.drawer.maxWidth }}>
      <DrawerMenu
        header={<DrawerHeader initials="OH" name="Omar Haddad" line2="EB9 B · Al-Arz School" />}
        groups={props.empty ? [] : groups}
        activeKey={active}
        onSelect={setActive}
        loading={props.loading}
        error={props.error}
        onRetry={() => {}}
        footer={<DrawerFooter onLogout={() => {}} />}
      />
    </View>
  );
}

const meta = {
  title: 'Navigation/DrawerMenu',
  component: DrawerMenu,
  args: { groups, onSelect: () => {} },
} satisfies Meta<typeof DrawerMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { render: () => <Panel /> };
export const Loading: Story = { render: () => <Panel empty loading /> };
export const Error: Story = { render: () => <Panel empty error /> };
