// Home cards (#04): the four spec card types, the agenda warning line, and opening the module.
import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import type { StudentHomeCard } from '../../../api/types/home';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { HomeInfoCard, useHomeCardModel } from './HomeInfoCard';

function Cards({ cards, onOpen }: { cards: StudentHomeCard[]; onOpen: (k: string) => void }) {
  const toModel = useHomeCardModel();
  return (
    <>
      {cards.map(toModel).map(m => (m ? <HomeInfoCard key={m.key} model={m} onOpen={onOpen} /> : null))}
    </>
  );
}

const CARDS: StudentHomeCard[] = [
  { type: 'newMaterials', count: 3 },
  { type: 'agenda', homeworkToDo: 2, lastUnsigned: '2026-11-13' },
  { type: 'attendance', rate: 97, late: 1, excused: 1 },
  { type: 'positiveNote', by: 'Mr. Nehme', text: 'Helped organise the ceremony rehearsal.' },
];

it('renders each card as in the prototype and opens its module', async () => {
  const onOpen = jest.fn();
  await renderWithProviders(<Cards cards={CARDS} onOpen={onOpen} />);
  expect(screen.getByText('New materials · 3')).toBeOnTheScreen();
  expect(screen.getByText('Agenda · Homework: 2 to do')).toBeOnTheScreen();
  expect(screen.getByTestId('home.card.agenda.body')).toHaveTextContent('Fri 13 Nov not signed by a parent');
  expect(screen.getByText('Attendance · 97% this term')).toBeOnTheScreen();
  expect(screen.getByText('Positive note from Mr. Nehme')).toBeOnTheScreen();
  await fireEvent.press(screen.getByTestId('home.card.attendance'));
  expect(onOpen).toHaveBeenCalledWith('attendance');
});

it('hides new materials at 0 and says all signed', async () => {
  await renderWithProviders(
    <Cards cards={[{ type: 'newMaterials', count: 0 }, { type: 'agenda', homeworkToDo: 0, lastUnsigned: null }]} onOpen={() => {}} />,
  );
  expect(screen.queryByTestId('home.card.newMaterials')).toBeNull();
  expect(screen.getByTestId('home.card.agenda.body')).toHaveTextContent('All signed ✓');
});

it('Arabic', async () => {
  await renderWithProviders(<Cards cards={CARDS} onOpen={() => {}} />, { language: 'ar' });
  expect(screen.getByText('مواد جديدة · 3')).toBeOnTheScreen();
});
