// Blueprint C07 ChildCard: selected, not selected, no attendance yet / no average.
// Server avatar colours are data; the subject palette stands in for them here.
import { subjectColors } from '../../../theme';
import React, { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-native';
import { Stack } from '../../../dev/StoryLayout';
import { ChildCard, type ChildCardChild } from './ChildCard';

const children: ChildCardChild[] = [
  { studentId: 'c1', fullName: 'Omar Haddad', className: 'EB9 B', studentNumber: 'ARZ-S-1041', avatarColor: subjectColors.M, attendanceToday: 'present', termAverage: 15.4 },
  { studentId: 'c2', fullName: 'Maya Haddad', className: 'EB6 A', studentNumber: 'ARZ-S-1187', avatarColor: subjectColors.Ar, attendanceToday: 'absent', termAverage: 16.2 },
  { studentId: 'c3', fullName: 'Karim Haddad', className: 'KG2', studentNumber: 'ARZ-S-1302', avatarColor: subjectColors.Hi, attendanceToday: null, termAverage: null },
];

function Switcher() {
  const [active, setActive] = useState('c1');
  return (
    <Stack gap={3}>
      {children.map(c => (
        <ChildCard key={c.studentId} child={c} selected={c.studentId === active} onPress={() => setActive(c.studentId)} />
      ))}
    </Stack>
  );
}

const meta = {
  title: 'Navigation/ChildCard',
  component: ChildCard,
  args: { child: children[0], selected: true, onPress: () => {} },
} satisfies Meta<typeof ChildCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};
export const Sheet: Story = { render: () => <Switcher /> };
