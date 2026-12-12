// Blueprint C63 ChatBubble: incoming, outgoing sent / sending / failed (retry).
import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-native';
import { Stack } from '../../../dev/StoryLayout';
import { ChatBubble } from './ChatBubble';

const meta = {
  title: 'Domain/ChatBubble',
  component: ChatBubble,
  args: { text: 'Hi Omar — great work on the radicals quiz, 18/20! 🎉', time: '09:10', isMine: false, senderName: 'Ms. Khoury' },
} satisfies Meta<typeof ChatBubble>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Incoming: Story = {};
export const Sent: Story = { args: { text: 'Merci Miss! When are corrections due?', time: '09:12', isMine: true } };
export const Sending: Story = { args: { text: 'See you Monday', time: '09:41', isMine: true, status: 'sending' } };
export const Failed: Story = { args: { text: 'See you Monday', time: '09:41', isMine: true, status: 'failed', onRetry: () => {} } };
export const Thread: Story = {
  render: () => (
    <Stack>
      <ChatBubble text="Hi Omar — great work on the radicals quiz, 18/20! 🎉" time="09:10" isMine={false} senderName="Ms. Khoury" />
      <ChatBubble text="Merci Miss! When are corrections due?" time="09:12" isMine />
      <ChatBubble text="By Monday. Keep it up!" time="09:12" isMine={false} senderName="Ms. Khoury" />
    </Stack>
  ),
};
