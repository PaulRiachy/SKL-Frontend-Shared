// Blueprint C42 ExamRow: next, later, done.
import type { Meta, StoryObj } from '@storybook/react-native';
import { ExamRow } from './ExamRow';

const meta = {
  title: 'Domain/ExamRow',
  component: ExamRow,
  args: {
    date: '2026-11-26',
    subject: 'French',
    subjectCode: 'Fr',
    start: '08:00',
    end: '10:00',
    room: 'Hall A',
    countdown: 10,
    state: 'next',
    onPress: () => {},
    onAddToCalendar: () => {},
  },
} satisfies Meta<typeof ExamRow>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Next: Story = {};
export const Later: Story = { args: { date: '2026-11-30', subject: 'Mathematics', subjectCode: 'M', countdown: 14, state: 'later' } };
export const Done: Story = {
  args: { date: '2026-10-23', subject: 'Mathematics — Test 1', subjectCode: 'M', state: 'done', result: '35/40', outOf20: 17.5 },
};
