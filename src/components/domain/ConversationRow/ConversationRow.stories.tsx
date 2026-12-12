// Blueprint C62 ConversationRow: unread, read, own last message, no messages yet, in one card.
import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-native';
import type { ConversationSummary } from '../../../api/types/messaging';
import { Card } from '../../primitives/Card';
import { ConversationRow } from './ConversationRow';

const NOW = new Date('2026-11-16T07:41:00Z');
const khoury: ConversationSummary = {
  conversationId: 'cnv-88',
  with: { userId: 'u-301', name: 'Ms. Khoury', role: 'teacher', detail: 'Mathematics', subjectCode: 'M' },
  about: { studentId: 'stu-1041', name: 'Omar Haddad', className: 'EB9 B' },
  last: { text: 'By Monday. Keep it up!', at: '2026-11-16T07:12:30Z', isMine: false },
  unread: 1,
};
const daccache: ConversationSummary = {
  ...khoury,
  conversationId: 'cnv-90',
  with: { userId: 'u-303', name: 'Mr. Daccache', role: 'teacher', detail: 'French', subjectCode: 'Fr' },
  last: { text: 'Bonjour Omar, n’oublie pas la rédaction pour jeudi !', at: '2026-11-15T16:20:00Z', isMine: false },
  unread: 0,
};

const meta = {
  title: 'Domain/ConversationRow',
  component: ConversationRow,
  args: { conversation: khoury, now: NOW, onPress: () => {} },
} satisfies Meta<typeof ConversationRow>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Unread: Story = {};
export const Read: Story = { args: { conversation: daccache } };
export const Mine: Story = { args: { conversation: { ...daccache, last: { text: 'Merci Monsieur !', at: '2026-11-12T10:00:00Z', isMine: true } } } };
export const NoMessages: Story = { args: { conversation: { ...daccache, last: null } } };
export const InACard: Story = {
  render: args => (
    <Card>
      <ConversationRow {...args} conversation={khoury} divider />
      <ConversationRow {...args} conversation={daccache} />
    </Card>
  ),
};
