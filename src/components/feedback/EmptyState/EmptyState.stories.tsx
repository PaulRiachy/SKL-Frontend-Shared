// Blueprint C49 EmptyState: with and without an action.
import type { Meta, StoryObj } from '@storybook/react-native';
import { EmptyState } from './EmptyState';

const meta = {
  title: 'Feedback/EmptyState',
  component: EmptyState,
  args: { icon: 'clipboard-list', title: 'No homework due', message: 'Enjoy your evening.' },
} satisfies Meta<typeof EmptyState>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithoutAction: Story = {};

export const WithAction: Story = {
  args: { icon: 'message-circle', title: 'No messages yet', message: 'Start a conversation with a teacher.', actionLabel: 'New message', onAction: () => {} },
};
