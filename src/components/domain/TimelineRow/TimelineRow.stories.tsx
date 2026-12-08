// Blueprint C40 TimelineRow: default, now, past, online.
import type { Meta, StoryObj } from '@storybook/react-native';
import { TimelineRow } from './TimelineRow';

const meta = {
  title: 'Domain/TimelineRow',
  component: TimelineRow,
  args: { start: '09:30', end: '10:20', period: 3, subject: 'English', code: 'En', room: '112', person: 'Ms. Zein' },
} satisfies Meta<typeof TimelineRow>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Now: Story = { args: { now: true, start: '08:40', end: '09:30', period: 2, subject: 'Mathematics', code: 'M', room: '204', person: 'Ms. Khoury' } };
export const Past: Story = { args: { past: true } };
export const Online: Story = {
  args: { subject: 'Life & Earth Sciences', code: 'Bi', period: 4, start: '10:40', end: '11:30', joinUrl: 'https://meet.alarz.edu.lb/eb9b-bio', onJoin: () => {} },
};
export const HomeNow: Story = {
  args: { highlight: 'now', start: '08:40', end: '09:30', period: 2, subject: 'Mathematics', code: 'M', room: '204', person: 'Ms. Khoury' },
};
export const HomeNext: Story = { args: { highlight: 'next', start: '10:40', end: '11:30', period: 4, subject: 'Life & Earth Sciences', code: 'Bi', room: 'Lab 2', person: 'Dr. Rahal' } };
export const TimetableRow: Story = { args: { timeOutside: true, start: '07:50', period: 1, subject: 'Arabic', code: 'Ar', room: '105', person: 'Mr. Itani' } };
export const TimetableNow: Story = {
  args: { timeOutside: true, now: true, start: '08:40', end: '09:30', period: 2, subject: 'Mathematics', code: 'M', room: '204', person: 'Ms. Khoury' },
};
export const TimetableJoin: Story = {
  args: { timeOutside: true, start: '10:40', period: 4, subject: 'Life & Earth Sciences', code: 'Bi', person: 'Online class · Dr. Rahal', joinUrl: 'https://meet.alarz.edu.lb/eb9b-bio', onJoin: () => {} },
};
export const TimetablePast: Story = { args: { timeOutside: true, past: true } };
