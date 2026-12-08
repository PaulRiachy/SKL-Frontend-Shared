// Blueprint C34 HeroCard: big number + action (next exam), stat chips (attendance), loading.
import type { Meta, StoryObj } from '@storybook/react-native';
import { HeroCard } from './HeroCard';

const meta = {
  title: 'Data display/HeroCard',
  component: HeroCard,
  args: {
    eyebrow: 'Next exam',
    title: 'Mathematics',
    caption: 'Tue 24 Nov · 08:00–10:00 · Room 12',
    value: 6,
    valueCaption: 'days away',
    action: { label: 'Add all exams to calendar', onPress: () => {} },
  },
} satisfies Meta<typeof HeroCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const NextExam: Story = {};
export const AttendanceRate: Story = {
  args: {
    eyebrow: 'Attendance rate',
    title: undefined,
    caption: '58 of 60 days',
    value: '97%',
    valueCaption: undefined,
    action: undefined,
    chips: [
      { key: 'present', label: 'Present 58', tone: 'success' },
      { key: 'late', label: 'Late 2', tone: 'warning' },
      { key: 'absent', label: 'Absent 1', tone: 'danger' },
      { key: 'excused', label: 'Excused 1', tone: 'info' },
    ],
  },
};
export const Loading: Story = { args: { loading: true } };
