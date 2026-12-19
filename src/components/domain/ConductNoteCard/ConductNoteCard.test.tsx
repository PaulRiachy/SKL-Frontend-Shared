// Blueprint C55 ConductNoteCard: type tag and bar tone, parent notified, start-side bar, parent actions.
import React from 'react';
import { StyleSheet } from 'react-native';
import { fireEvent, screen } from '@testing-library/react-native';
import type { ConductNote } from '../../../api/types/conduct';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { ConductNoteCard } from './ConductNoteCard';

const note: ConductNote = {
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

it('shows the category, type tag, text, author line and Parent notified, read as one element', async () => {
  await renderWithProviders(<ConductNoteCard note={note} />);
  expect(screen.getByText('Homework')).toBeOnTheScreen();
  expect(screen.getByText('Concern')).toBeOnTheScreen();
  expect(screen.getByText('Ms. Salameh · Wed 11 Nov')).toBeOnTheScreen();
  expect(screen.getByTestId('conductNote.cn-802.notified')).toBeOnTheScreen();
  expect(screen.getByLabelText(/Homework, Concern, Map exercise not handed in\./)).toBeOnTheScreen();
  // Students never see the parent actions.
  expect(screen.queryByTestId('conductNote.cn-802.acknowledge')).toBeNull();
});

it('shows a lower-case backend category as a title (checked live, C49)', async () => {
  await renderWithProviders(<ConductNoteCard note={{ ...note, category: 'behaviour' }} />);
  expect(screen.getByText('Behaviour')).toBeOnTheScreen();
  expect(screen.queryByText('behaviour')).toBeNull();
});

it('puts the coloured bar on the start side (RTL-safe)', async () => {
  await renderWithProviders(<ConductNoteCard note={note} />);
  const style = StyleSheet.flatten(screen.getByTestId('conductNote.cn-802').props.style);
  expect(style.borderStartWidth).toBeGreaterThan(0);
  expect(style.borderLeftWidth).toBeUndefined();
});

it('labels a detention as such and hides Parent notified when false', async () => {
  await renderWithProviders(<ConductNoteCard note={{ ...note, type: 'detention', parentNotified: false }} />);
  expect(screen.getByText('Detention')).toBeOnTheScreen();
  expect(screen.queryByTestId('conductNote.cn-802.notified')).toBeNull();
});

it('parent: acknowledge and reply call back; acknowledged notes show the tag instead', async () => {
  const onAcknowledge = jest.fn();
  const onReply = jest.fn();
  const view = await renderWithProviders(<ConductNoteCard note={{ ...note, acknowledged: false, replySent: false }} onAcknowledge={onAcknowledge} onReply={onReply} />);
  await fireEvent.press(screen.getByTestId('conductNote.cn-802.acknowledge'));
  await fireEvent.press(screen.getByTestId('conductNote.cn-802.reply'));
  expect(onAcknowledge).toHaveBeenCalledWith(expect.objectContaining({ id: 'cn-802' }));
  expect(onReply).toHaveBeenCalledTimes(1);
  await view.rerender(<ConductNoteCard note={{ ...note, acknowledged: true, replySent: true }} onAcknowledge={onAcknowledge} onReply={onReply} />);
  expect(screen.getByTestId('conductNote.cn-802.acknowledged')).toBeOnTheScreen();
  expect(screen.queryByTestId('conductNote.cn-802.acknowledge')).toBeNull();
});

it('positive notes never offer the parent actions', async () => {
  await renderWithProviders(<ConductNoteCard note={{ ...note, type: 'positive' }} onAcknowledge={jest.fn()} onReply={jest.fn()} />);
  expect(screen.getByText('Positive')).toBeOnTheScreen();
  expect(screen.queryByTestId('conductNote.cn-802.acknowledge')).toBeNull();
  expect(screen.queryByTestId('conductNote.cn-802.reply')).toBeNull();
});

it('Arabic (RTL): translated tags, server text as-is, dark mode renders', async () => {
  await renderWithProviders(<ConductNoteCard note={{ ...note, type: 'warning' }} />, { language: 'ar', appearance: 'dark' });
  expect(screen.getByText('إنذار')).toBeOnTheScreen();
  expect(screen.getByText('تم إبلاغ الأهل')).toBeOnTheScreen();
  expect(screen.getByText('Map exercise not handed in.')).toBeOnTheScreen();
});
