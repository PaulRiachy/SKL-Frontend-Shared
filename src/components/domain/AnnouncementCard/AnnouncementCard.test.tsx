// School news card: author line, relative time, cedar vs initials, tag, attachments, highlight.
import React from 'react';
import { StyleSheet } from 'react-native';
import { fireEvent, screen } from '@testing-library/react-native';
import type { Announcement } from '../../../api/types/announcements';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { AnnouncementCard, initialsOf } from './AnnouncementCard';

const now = new Date('2026-11-16T07:41:00Z');
const post: Announcement = {
  id: 'ann-31',
  by: { name: 'Ms. Khoury', detail: 'Maths EB9 B' },
  scope: 'class',
  tag: null,
  isHighlighted: false,
  title: 'Radicals quiz results are in',
  body: 'Class average 14.3/20.',
  attachments: [],
  status: 'published',
  at: '2026-11-16T07:21:00Z',
  audienceLabel: null,
};

it('initials skip honorifics', () => {
  expect(initialsOf('Ms. Khoury')).toBe('K');
  expect(initialsOf('Dr. Hana Rahal')).toBe('HR');
});

it('class post: initials, "name · detail", relative time, title and body as one element', async () => {
  await renderWithProviders(<AnnouncementCard announcement={post} now={now} />);
  expect(screen.getByText('K')).toBeOnTheScreen();
  expect(screen.getByText('Ms. Khoury · Maths EB9 B')).toBeOnTheScreen();
  expect(screen.getByText('20 min ago')).toBeOnTheScreen();
  expect(screen.getByLabelText(/Ms\. Khoury · Maths EB9 B, 20 min ago, Radicals quiz results are in/)).toBeOnTheScreen();
  expect(screen.queryByTestId('announcement.ann-31.cedar')).toBeNull();
});

it('school post: the cedar logo and the tag', async () => {
  await renderWithProviders(
    <AnnouncementCard
      announcement={{ ...post, scope: 'school', by: { name: 'Al-Arz Administration', detail: '' }, tag: 'School' }}
      now={now}
    />,
  );
  expect(screen.getByTestId('announcement.ann-31.cedar', { includeHiddenElements: true })).toBeOnTheScreen();
  expect(screen.getByText('Al-Arz Administration')).toBeOnTheScreen();
  expect(screen.getByText('School')).toBeOnTheScreen();
});

it('attachments call back', async () => {
  const onOpen = jest.fn();
  await renderWithProviders(
    <AnnouncementCard
      announcement={{
        ...post,
        attachments: [
          { fileId: 'f1', name: 'Rules.pdf' },
          { fileId: 'f2', name: 'Layout.png' },
        ],
      }}
      now={now}
      onOpenAttachment={onOpen}
    />,
  );
  await fireEvent.press(screen.getByLabelText('Open attachment Layout.png'));
  expect(onOpen).toHaveBeenCalledWith(expect.objectContaining({ id: 'ann-31' }), 1);
});

it('highlighted posts get a border instead of a shadow', async () => {
  await renderWithProviders(<AnnouncementCard announcement={{ ...post, isHighlighted: true }} now={now} />);
  const style = StyleSheet.flatten(screen.getByTestId('announcement.ann-31').props.style);
  expect(style.borderWidth).toBeGreaterThan(0);
});

it('onPress opens the post (P65); without it the card is not a button', async () => {
  const onPress = jest.fn();
  await renderWithProviders(<AnnouncementCard announcement={post} now={now} onPress={onPress} />);
  fireEvent.press(screen.getByTestId('announcement.ann-31.open'));
  expect(onPress).toHaveBeenCalledWith(post);
});

it('no onPress: the open area does nothing', async () => {
  await renderWithProviders(<AnnouncementCard announcement={post} now={now} />);
  expect(screen.getByTestId('announcement.ann-31.open').props.accessibilityRole).toBeUndefined();
});
