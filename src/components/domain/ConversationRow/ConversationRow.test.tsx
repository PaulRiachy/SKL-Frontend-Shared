// Blueprint C62 ConversationRow: one label, unread pill, "You:" prefix, chat stamps, press.
import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import type { ConversationSummary } from '../../../api/types/messaging';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { ConversationRow, initialsOf } from './ConversationRow';

const NOW = new Date('2026-11-16T07:41:00Z');
const c: ConversationSummary = {
  conversationId: 'cnv-88',
  with: { userId: 'u-301', name: 'Ms. Khoury', role: 'teacher', detail: 'Mathematics', subjectCode: 'M' },
  about: null,
  last: { text: 'By Monday. Keep it up!', at: '2026-11-16T07:12:30Z', isMine: false },
  unread: 1,
};

it('unread: pill, today time, one label, press', async () => {
  const onPress = jest.fn();
  await renderWithProviders(<ConversationRow conversation={c} now={NOW} onPress={onPress} />);
  expect(screen.getByTestId('messages.row.cnv-88.unread')).toBeOnTheScreen();
  expect(screen.getByText('09:12')).toBeOnTheScreen();
  expect(screen.getByText('MK', { includeHiddenElements: true })).toBeTruthy();
  await fireEvent.press(screen.getByLabelText('Ms. Khoury, Mathematics, 1 unread message, By Monday. Keep it up!, 09:12'));
  expect(onPress).toHaveBeenCalledWith(c);
});

it('read, own last message: "You:" prefix, no pill; yesterday and weekday stamps', async () => {
  await renderWithProviders(
    <>
      <ConversationRow conversation={{ ...c, unread: 0, last: { text: 'Merci', at: '2026-11-15T10:00:00Z', isMine: true } }} now={NOW} onPress={() => {}} />
      <ConversationRow conversation={{ ...c, conversationId: 'b', unread: 0, last: { ...c.last!, at: '2026-11-12T10:00:00Z' } }} now={NOW} onPress={() => {}} />
    </>,
  );
  expect(screen.queryByTestId('messages.row.cnv-88.unread')).toBeNull();
  expect(screen.getByText('You: Merci')).toBeOnTheScreen();
  expect(screen.getByText('Yesterday')).toBeOnTheScreen();
  expect(screen.getByText('Thu')).toBeOnTheScreen();
});

it('Arabic: translated prefix; initials', async () => {
  await renderWithProviders(<ConversationRow conversation={{ ...c, last: { ...c.last!, isMine: true } }} now={NOW} onPress={() => {}} />, { language: 'ar' });
  expect(screen.getByText('أنت: By Monday. Keep it up!')).toBeOnTheScreen();
  expect(initialsOf('Omar  Haddad Jr')).toBe('OH');
});
