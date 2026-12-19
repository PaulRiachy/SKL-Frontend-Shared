// Blueprint C07 ChildCard: a radio with the child's summary, attendance + average tags, selected state.
import { subjectColors } from '../../../theme';
import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { ChildCard, type ChildCardChild } from './ChildCard';

const omar: ChildCardChild = {
  studentId: 'c1',
  fullName: 'Omar Haddad',
  className: 'EB9 B',
  studentNumber: 'ARZ-S-1041',
  avatarColor: subjectColors.M,
  attendanceToday: 'present',
  termAverage: 15.4,
};

it('reads the whole summary and is selectable', async () => {
  const onPress = jest.fn();
  await renderWithProviders(<ChildCard child={omar} onPress={onPress} />);
  const card = screen.getByRole('radio');
  expect(card).toHaveAccessibleName('Omar Haddad, EB9 B, #ARZ-S-1041, Present, 15.4/20 avg');
  expect(card).not.toBeChecked();
  await fireEvent.press(card);
  expect(onPress).toHaveBeenCalled();
});

it('shows Selected when selected', async () => {
  await renderWithProviders(<ChildCard child={omar} selected onPress={() => {}} />);
  expect(screen.getByRole('radio')).toBeChecked();
  expect(screen.getByTestId('childCard.c1.selected')).toBeOnTheScreen();
});

it('a whole average keeps its decimal, like the Home tile', async () => {
  await renderWithProviders(<ChildCard child={{ ...omar, termAverage: 16 }} onPress={() => {}} />);
  expect(screen.getByText('16.0/20 avg')).toBeOnTheScreen();
});

it('handles no attendance yet and no average', async () => {
  await renderWithProviders(
    <ChildCard child={{ ...omar, attendanceToday: null, termAverage: null }} onPress={() => {}} />,
    { language: 'fr' },
  );
  expect(screen.queryByTestId('childCard.c1.average')).toBeNull();
  expect(screen.getByTestId('childCard.c1.attendance')).toBeOnTheScreen();
});

it('renders when the backend sends no avatar colour (checked live, C49)', async () => {
  await renderWithProviders(<ChildCard child={{ ...omar, avatarColor: null }} onPress={() => {}} />);
  expect(screen.getByRole('radio')).toBeOnTheScreen();
});
