// Gradebook assessment card (C31): published with an average, a draft not graded, each type tile, a long title.
import type { Meta, StoryObj } from '@storybook/react-native';
import { AssessmentRow } from './AssessmentRow';

const meta = {
  title: 'Domain/AssessmentRow',
  component: AssessmentRow,
  args: { title: 'Quiz — Radicals & real numbers', type: 'quiz', maxScore: 20, weightPct: 15, status: 'published', avg: 14.3, onPress: () => {} },
} satisfies Meta<typeof AssessmentRow>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Published: Story = {};
export const DraftNotGraded: Story = { args: { title: '1st term exam', type: 'exam', weightPct: 40, status: 'draft', avg: null } };
export const Test: Story = { args: { title: 'Test 1 — Factorisation & identities', type: 'test', maxScore: 40, weightPct: 30, avg: 13.4 } };
export const Homework: Story = { args: { title: "Homework — Thales' theorem", type: 'homework', maxScore: 10, weightPct: 5, avg: 15.5 } };
export const Project: Story = {
  args: { title: 'Project — Statistics of our school canteen, survey and charts', type: 'project', maxScore: 20, weightPct: 10, status: 'draft', avg: 12 },
};
