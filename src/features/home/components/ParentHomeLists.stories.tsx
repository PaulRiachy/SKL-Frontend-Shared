// Parent Home lists (#04): "For Omar" with every row type, and recent activity.
import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-native';
import type { ForChildItem, RecentActivityItem } from '../../../api/types/home';
import { Stack } from '../../../dev/StoryLayout';
import { ForChildList } from './ForChildList';
import { RecentActivityList } from './RecentActivityList';

const FOR_CHILD: ForChildItem[] = [
  { type: 'nextExam', title: 'French exam', detail: 'Thu 26 Nov · 08:00 · Hall A', date: '2026-11-26', count: null },
  { type: 'agendaUnsigned', title: 'Agenda to sign', detail: 'Fri 13 Nov and Mon 16 Nov', count: 2, date: null },
  { type: 'classMaterials', title: 'New class materials', detail: null, count: 3, date: null },
  { type: 'missingHomework', title: 'Missing homework', detail: 'History · Map exercise', count: 1, date: null },
  { type: 'permissionSlip', title: 'Permission slip to sign', detail: 'National Museum of Beirut', count: 1, date: null },
  { type: 'meeting', title: 'Meeting booked · Ms. Khoury', detail: 'Wed 18 Nov · 15:20', date: '2026-11-18', count: null },
  { type: 'unreadNotifications', title: 'Unread notifications', detail: null, count: 3, date: null },
];

const RECENT: RecentActivityItem[] = [
  { type: 'checkIn', title: 'Checked in · 07:41', at: '2026-11-16T05:41:00Z' },
  { type: 'grade', title: 'Mathematics · Quiz — Radicals · 18/20', at: '2026-11-16T07:00:00Z' },
  { type: 'agendaSigned', title: 'Agenda signed · Thu 12 Nov', at: '2026-11-12T17:20:00Z' },
];

function Lists({ linked }: { linked: boolean }) {
  return (
    <Stack>
      <ForChildList items={FOR_CHILD} today="2026-11-16" canOpen={() => linked} onOpen={() => {}} />
      <RecentActivityList items={RECENT} now={new Date('2026-11-16T07:41:00Z')} canOpen={() => linked} onOpen={() => {}} />
    </Stack>
  );
}

const meta = { title: 'Home/ParentHomeLists', component: Lists, args: { linked: true } } satisfies Meta<typeof Lists>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Linked: Story = {};
export const NotLinked: Story = { args: { linked: false } };
