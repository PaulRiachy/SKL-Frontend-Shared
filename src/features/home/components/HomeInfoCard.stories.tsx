// Home cards (#04): the four spec card types, and the agenda "all signed" variant.
import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-native';
import type { StudentHomeCard } from '../../../api/types/home';
import { Stack } from '../../../dev/StoryLayout';
import { HomeInfoCard, useHomeCardModel } from './HomeInfoCard';

function Cards({ cards }: { cards: StudentHomeCard[] }) {
  const toModel = useHomeCardModel();
  return (
    <Stack>
      {cards.map(toModel).map(m => (m ? <HomeInfoCard key={m.key} model={m} onOpen={() => {}} /> : null))}
    </Stack>
  );
}

const meta = {
  title: 'Home/HomeInfoCard',
  component: Cards,
  args: {
    cards: [
      { type: 'newMaterials', count: 3 },
      { type: 'agenda', homeworkToDo: 2, lastUnsigned: '2026-11-13' },
      { type: 'attendance', rate: 97, late: 1, excused: 1 },
      { type: 'positiveNote', by: 'Mr. Nehme', text: 'Helped organise the Independence Day ceremony rehearsal.' },
    ],
  },
} satisfies Meta<typeof Cards>;

export default meta;
type Story = StoryObj<typeof meta>;

export const StudentCards: Story = {};
export const AllSigned: Story = { args: { cards: [{ type: 'agenda', homeworkToDo: 0, lastUnsigned: null }] } };
