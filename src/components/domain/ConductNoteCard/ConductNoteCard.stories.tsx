// Blueprint C55 ConductNoteCard: the four types, parent notified, parent actions and acknowledged.
import type { Meta, StoryObj } from '@storybook/react-native';
import type { ConductNote } from '../../../api/types/conduct';
import { ConductNoteCard } from './ConductNoteCard';

const concern: ConductNote = {
  id: 'cn-802',
  type: 'concern',
  category: 'Homework',
  text: 'Map exercise not handed in.',
  by: { name: 'Ms. Salameh', role: 'teacher' },
  date: '2026-11-11',
  parentNotified: true,
  acknowledged: null,
  replySent: null,
};

const meta = {
  title: 'Domain/ConductNoteCard',
  component: ConductNoteCard,
  args: { note: concern },
} satisfies Meta<typeof ConductNoteCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Concern: Story = {};
export const Positive: Story = {
  args: {
    note: { ...concern, id: 'cn-801', type: 'positive', category: 'Participation', text: 'Excellent explanation of rationalising denominators to the class.', by: { name: 'Ms. Khoury', role: 'teacher' }, parentNotified: false },
  },
};
export const Warning: Story = { args: { note: { ...concern, id: 'cn-811', type: 'warning', category: 'Behaviour', text: 'Talking during the French dictation after two reminders.' } } };
export const Detention: Story = { args: { note: { ...concern, id: 'cn-812', type: 'detention', category: 'Behaviour', by: { name: 'Administration', role: 'office' } } } };
export const ParentActions: Story = { args: { note: { ...concern, acknowledged: false, replySent: false }, onAcknowledge: () => {}, onReply: () => {} } };
export const Acknowledged: Story = { args: { note: { ...concern, acknowledged: true, replySent: true }, onAcknowledge: () => {}, onReply: () => {} } };
