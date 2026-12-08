// Blueprint C39 EventRow: one per calendar type colour, with a time, a child name and pressable.
import type { Meta, StoryObj } from '@storybook/react-native';
import { EventRow } from './EventRow';

const meta = {
  title: 'Data display/EventRow',
  component: EventRow,
  args: { date: '2026-11-18', type: 'deadline', title: "Maths — Thales' theorem worksheet due" },
} satisfies Meta<typeof EventRow>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Deadline: Story = { args: { onPress: () => {} } };
export const Meeting: Story = { args: { type: 'meeting', title: 'Parent–teacher meetings (EB9)', start: '15:00', end: '18:00' } };
export const Event: Story = { args: { date: '2026-11-20', type: 'event', title: 'Independence Day ceremony 🇱🇧', start: '08:00' } };
export const Holiday: Story = { args: { date: '2026-11-22', type: 'holiday', title: 'Independence Day 🇱🇧' } };
export const Exam: Story = { args: { date: '2026-11-26', type: 'exam', title: '1st term exams begin' } };
export const FeeDueForChild: Story = { args: { date: '2026-11-30', type: 'feeDue', title: 'School bus — 1st term', subtitle: 'Omar' } };
