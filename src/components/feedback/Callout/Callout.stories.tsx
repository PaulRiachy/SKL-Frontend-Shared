// Blueprint C45 Callout: info, warning, danger, success; pressable with a trailing chevron.
import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-native';
import { Stack } from '../../../dev/StoryLayout';
import { Icon } from '../../primitives/Icon';
import { Callout } from './Callout';

const meta = {
  title: 'Feedback/Callout',
  component: Callout,
  args: { tone: 'info', title: 'Fees are managed by a parent', text: 'Ask your parent to pay from the parent app.' },
} satisfies Meta<typeof Callout>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Variants: Story = {
  render: () => (
    <Stack gap={3}>
      <Callout tone="info" title="Fees are managed by a parent" text="Ask your parent to pay from the parent app." />
      <Callout tone="warning" icon="lock" title="Report card locked" text="Released on 20 Dec." />
      <Callout tone="danger" title="Missed class" text="You were absent from Physics, period 3." />
      <Callout
        tone="success"
        title="Agenda signed"
        text="Signed by your parent today."
        onPress={() => {}}
        trailing={<Icon name="chevron-right" color="successOn" />}
      />
    </Stack>
  ),
};
