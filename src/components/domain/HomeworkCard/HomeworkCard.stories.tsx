// Blueprint C52 HomeworkCard: to do, due soon, missing (with reminder), returned for redo, submitted late, marked.
import type { Meta, StoryObj } from '@storybook/react-native';
import { HomeworkCard, type HomeworkCardItem } from './HomeworkCard';

const base: HomeworkCardItem = {
  homeworkId: 'hw-418',
  title: 'Factorisation problems',
  subject: 'Mathematics',
  subjectCode: 'M',
  teacher: 'Ms. Khoury',
  dueAt: '2026-11-23T05:40:00Z',
  status: 'todo',
  submittedAt: null,
  late: null,
  score: null,
  maxScore: null,
  feedback: null,
  feedbackBy: null,
  reminderSentAt: null,
  redo: null,
};

const meta = {
  title: 'Domain/HomeworkCard',
  component: HomeworkCard,
  args: { homework: base, today: '2026-11-16', onPress: () => {} },
} satisfies Meta<typeof HomeworkCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ToDo: Story = {};
export const DueSoon: Story = { args: { homework: { ...base, dueAt: '2026-11-18T05:40:00Z' } } };
export const Missing: Story = {
  args: {
    homework: {
      ...base,
      title: "Map exercise — Lebanon's regions",
      subject: 'History, Geography & Civics',
      subjectCode: 'Hi',
      teacher: 'Ms. Salameh',
      dueAt: '2026-11-10T05:40:00Z',
      status: 'missing',
      reminderSentAt: '2026-11-11T15:00:00Z',
    },
  },
};
export const ReturnedForRedo: Story = {
  args: { homework: { ...base, redo: { reason: 'Only problems 1–3 were in the photo.', at: '2026-11-14T09:15:00Z' } } },
};
export const SubmittedLate: Story = {
  args: { homework: { ...base, status: 'submitted', submittedAt: '2026-11-24T15:00:00Z', late: true } },
};
export const Marked: Story = {
  args: {
    homework: {
      ...base,
      title: 'Exercises p.84 — Radicals',
      status: 'marked',
      submittedAt: '2026-11-12T05:10:00Z',
      late: false,
      score: 9,
      maxScore: 10,
      feedback: 'Very clean work. Check exercise 7 — simplify the final radical.',
      feedbackBy: 'Ms. Khoury',
    },
  },
};
