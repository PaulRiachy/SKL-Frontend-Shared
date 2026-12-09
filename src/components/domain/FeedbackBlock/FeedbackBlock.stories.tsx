// Blueprint C53 FeedbackBlock: list card (label above) and sheet (signature under).
import type { Meta, StoryObj } from '@storybook/react-native';
import { FeedbackBlock } from './FeedbackBlock';

const meta = {
  title: 'Domain/FeedbackBlock',
  component: FeedbackBlock,
  args: { author: 'Ms. Khoury', text: 'Very clean work. Check exercise 7 — simplify the final radical.' },
} satisfies Meta<typeof FeedbackBlock>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Card: Story = {};
export const Sheet: Story = { args: { variant: 'sheet' } };
export const NoAuthor: Story = { args: { author: undefined, text: 'Bon travail, mais attention aux accords.' } };
