// Blueprint C40 TimelineRow: summary label, now variant, join button, Arabic.
import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { TimelineRow } from './TimelineRow';

const base = { start: '09:30', end: '10:20', period: 3, subject: 'English', code: 'En', room: '112', person: 'Ms. Zein' };

it('reads period, time, subject, room and teacher as one', async () => {
  await renderWithProviders(<TimelineRow {...base} />);
  expect(screen.getByLabelText('P3, 09:30, English, Room 112 · Ms. Zein')).toBeOnTheScreen();
});

it('now: Now badge and the end time', async () => {
  await renderWithProviders(<TimelineRow {...base} now testID="row" />);
  expect(screen.getByTestId('row.now')).toBeOnTheScreen();
  expect(screen.getByText('ends 10:20')).toBeOnTheScreen();
});

it('online lesson: Join opens the link; the row presses too', async () => {
  const onJoin = jest.fn();
  const onPress = jest.fn();
  await renderWithProviders(<TimelineRow {...base} joinUrl="https://meet/x" onJoin={onJoin} onPress={onPress} testID="row" />);
  await fireEvent.press(screen.getByTestId('row.join'));
  expect(onJoin).toHaveBeenCalledWith('https://meet/x');
  await fireEvent.press(screen.getByTestId('row'));
  expect(onPress).toHaveBeenCalled();
});

it('Arabic', async () => {
  await renderWithProviders(<TimelineRow {...base} subject="اللغة الإنجليزية" now />, { language: 'ar' });
  expect(screen.getByText('الآن')).toBeOnTheScreen();
});

it('highlight now: the tag, the end time and room · teacher (home card)', async () => {
  await renderWithProviders(<TimelineRow {...base} highlight="now" testID="home.now" />);
  expect(screen.getByTestId('home.now.tag')).toHaveTextContent('Now · Period 3');
  expect(screen.getByTestId('home.now.when')).toHaveTextContent('ends 10:20');
  expect(screen.getByText('Room 112 · Ms. Zein')).toBeOnTheScreen();
});

it('highlight next: starts at', async () => {
  await renderWithProviders(<TimelineRow {...base} highlight="next" testID="home.now" />, { language: 'fr' });
  expect(screen.getByTestId('home.now.tag')).toHaveTextContent('Ensuite · Période 3');
  expect(screen.getByTestId('home.now.when')).toHaveTextContent('début à 09:30');
});

it('timeOutside (timetable): time column, a small Now tag, no "ends" line', async () => {
  await renderWithProviders(<TimelineRow {...base} timeOutside now testID="tt.row" />);
  expect(screen.getByTestId('tt.row.now')).toHaveTextContent('Now');
  expect(screen.getByText('09:30')).toBeOnTheScreen();
  expect(screen.getByText('P3')).toBeOnTheScreen();
  expect(screen.queryByText('ends 10:20')).toBeNull();
  expect(screen.getByText('Room 112 · Ms. Zein')).toBeOnTheScreen();
});

it('timeOutside: the small Join pill opens the link', async () => {
  const onJoin = jest.fn();
  await renderWithProviders(<TimelineRow {...base} timeOutside joinUrl="https://meet/x" onJoin={onJoin} testID="tt.row" />);
  await fireEvent.press(screen.getByTestId('tt.row.join'));
  expect(onJoin).toHaveBeenCalledWith('https://meet/x');
  expect(screen.getByLabelText('Join the online English lesson')).toBeOnTheScreen();
});
