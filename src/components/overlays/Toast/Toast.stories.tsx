// Blueprint C51 Toast: success, error with Retry, info with Undo. The decorator provides ToastProvider.
import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-native';
import { Stack } from '../../../dev/StoryLayout';
import { Button } from '../../primitives/Button';
import { useToast } from './Toast';

function ToastDemo() {
  const toast = useToast();
  return (
    <Stack gap={3}>
      <Button label="Saved (success)" onPress={() => toast.show({ message: 'Changes saved', tone: 'success' })} />
      <Button
        variant="secondary"
        label="Failed (error + Retry)"
        onPress={() => toast.show({ message: "Couldn't send", tone: 'error', action: { label: 'Retry', onPress: () => {} } })}
      />
      <Button
        variant="secondary"
        label="Deleted (info + Undo)"
        onPress={() => toast.show({ message: 'Draft deleted', action: { label: 'Undo', onPress: () => {} } })}
      />
    </Stack>
  );
}

const meta = {
  title: 'Overlays/Toast',
  component: ToastDemo,
} satisfies Meta<typeof ToastDemo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Demo: Story = {};
