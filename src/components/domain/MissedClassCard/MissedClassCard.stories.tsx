// Blueprint C57 MissedClassCard: an excused absence with three lessons.
import type { Meta, StoryObj } from '@storybook/react-native';
import { MissedClassCard } from './MissedClassCard';

const meta = {
  title: 'Domain/MissedClassCard',
  component: MissedClassCard,
  args: {
    missed: {
      date: '2026-11-06',
      reason: 'excused',
      lessons: ['Mathematics · Ch.3 Radicals — simplifying', 'Arabic · نص «الأرز»', 'English · Reading — “My Lebanon”'],
    },
    onOpen: () => {},
  },
} satisfies Meta<typeof MissedClassCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Excused: Story = {};
export const Unexcused: Story = { args: { missed: { date: '2026-11-06', reason: 'unexcused', lessons: ['Mathematics · Ch.3 Radicals — simplifying'] } } };
