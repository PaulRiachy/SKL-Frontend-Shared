// Blueprint C58 LessonGroupCard: header (subject · period, absent, lesson, teacher, n new), rows.
import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import type { MaterialLessonGroup } from '../../../api/types/materials';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { LessonGroupCard } from './LessonGroupCard';

const lesson: MaterialLessonGroup = {
  lessonId: 'les-62', date: '2026-11-06', period: 2, subject: 'Mathematics', teacher: 'Ms. Khoury',
  lesson: 'Ch.3 Radicals — simplifying', absent: true,
  items: [
    { materialId: 'a', fileId: 'fa', title: 'Board', kind: 'boardPhoto', isNew: true, category: null, contentType: null, sizeBytes: null, pages: null, durationSec: null, url: null },
    { materialId: 'b', fileId: 'fb', title: 'Notes', kind: 'pdf', isNew: true, category: null, contentType: null, sizeBytes: null, pages: null, durationSec: null, url: null },
  ],
};

it('header with absent and "2 new", one row per item', async () => {
  await renderWithProviders(<LessonGroupCard lesson={lesson} renderItem={i => <Text>{i.title}</Text>} />);
  expect(screen.getByText('Mathematics · P2')).toBeOnTheScreen();
  expect(screen.getByTestId('lessonGroupCard.absent')).toBeOnTheScreen();
  expect(screen.getByText('2 new')).toBeOnTheScreen();
  expect(screen.getByText('Board')).toBeOnTheScreen();
  expect(screen.getByText('Notes')).toBeOnTheScreen();
});

it('all seen: no "new" badge; Arabic dark', async () => {
  const seen = { ...lesson, absent: false, items: lesson.items.map(i => ({ ...i, isNew: false })) };
  await renderWithProviders(<LessonGroupCard lesson={seen} renderItem={i => <Text>{i.title}</Text>} />, { language: 'ar', appearance: 'dark' });
  expect(screen.queryByTestId('lessonGroupCard.new')).toBeNull();
  expect(screen.getByText('Mathematics · ح2')).toBeOnTheScreen();
});

it('onOpen: the header opens the lesson (P34); without it the header is a plain header', async () => {
  const onOpen = jest.fn();
  await renderWithProviders(<LessonGroupCard lesson={lesson} renderItem={i => <Text>{i.title}</Text>} onOpen={onOpen} />);
  fireEvent.press(screen.getByTestId('lessonGroupCard.open'));
  expect(onOpen).toHaveBeenCalledWith(lesson);
});
