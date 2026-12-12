// Blueprint C20 ChatComposer: empty (send disabled), typing, sending, rate limited, near the limit, disabled.
import React, { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-native';
import { ChatComposer } from './ChatComposer';

const meta = {
  title: 'Inputs/ChatComposer',
  component: ChatComposer,
  args: { value: '', onChange: () => {}, onSend: () => {} },
} satisfies Meta<typeof ChatComposer>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};
export const Typing: Story = { args: { value: 'Merci Miss! When are corrections due?' } };
export const Sending: Story = { args: { value: '', sending: true } };
export const RateLimited: Story = { args: { value: 'One more', rateLimited: true } };
export const NearLimit: Story = { args: { value: 'x'.repeat(1850) } };
export const Disabled: Story = { args: { disabled: true } };
function LiveComposer(args: React.ComponentProps<typeof ChatComposer>) {
  const [value, setValue] = useState('');
  return <ChatComposer {...args} value={value} onChange={setValue} onSend={() => setValue('')} />;
}

export const Live: Story = { render: args => <LiveComposer {...args} /> };
