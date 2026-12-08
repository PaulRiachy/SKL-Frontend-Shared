// Blueprint C01 ScreenHeader: menu, back, subtitle, actions, contact (avatar), scrolled.
import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-native';
import { Stack } from '../../../dev/StoryLayout';
import { SubjectAvatar } from '../../primitives/SubjectAvatar';
import { ScreenHeader } from './ScreenHeader';

const meta = {
  title: 'Navigation/ScreenHeader',
  component: ScreenHeader,
  args: { screen: 'story', title: 'Grades', leading: 'menu', onLeading: () => {} },
} satisfies Meta<typeof ScreenHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Variants: Story = {
  render: () => (
    <Stack gap={4}>
      <ScreenHeader screen="menu" title="Homework" onLeading={() => {}} />
      <ScreenHeader screen="sub" title="Agenda" subtitle="Grade 9 B · Week of 16 Nov" leading="back" onLeading={() => {}} />
      <ScreenHeader
        screen="actions"
        title="Notifications"
        onLeading={() => {}}
        actions={[{ icon: 'check', accessibilityLabel: 'Mark all read', onPress: () => {} }]}
      />
      <ScreenHeader
        screen="contact"
        title="Mrs. Khoury"
        subtitle="Mathematics teacher"
        leading="back"
        onLeading={() => {}}
        avatar={<SubjectAvatar code="M" size={40} />}
      />
      <ScreenHeader screen="scrolled" title="Scrolled" scrolled onLeading={() => {}} />
    </Stack>
  ),
};
