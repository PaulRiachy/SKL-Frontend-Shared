// FaqRow (#37 Help): closed by default, a tap opens the answer.
import type { Meta, StoryObj } from '@storybook/react-native';
import { FaqRow } from './FaqRow';

const meta = {
  title: 'Features/Help/FaqRow',
  component: FaqRow,
  args: {
    question: "I can't log in to the app",
    answer: 'Use the email address you gave the school and tap “Forgot?” on the sign-in screen.',
  },
} satisfies Meta<typeof FaqRow>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Closed: Story = {};
