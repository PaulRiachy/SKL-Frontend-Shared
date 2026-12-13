// Blueprint C56 AgendaDayCard + AgendaSignature: sections, later today, homework badges, remarks, presses,
// the three signature states.
import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { AgendaDayCard, homeworkBadge } from './AgendaDayCard';
import { AgendaSignature } from './AgendaSignature';
import { signedDay, todayDay } from './fixtures';

it('a signed day: covered lessons, homework, notes and two remarks', async () => {
  const onOpenLesson = jest.fn();
  const onOpenHomework = jest.fn();
  await renderWithProviders(<AgendaDayCard day={signedDay} onOpenLesson={onOpenLesson} onOpenHomework={onOpenHomework} />);
  expect(screen.getByText('Covered in class')).toBeOnTheScreen();
  expect(screen.getByText('نص «الأرز» — شرح المفردات')).toBeOnTheScreen();
  expect(screen.getByText('Teacher remarks')).toBeOnTheScreen();
  expect(screen.getByText('Concern')).toBeOnTheScreen();
  expect(screen.getByText('Missing')).toBeOnTheScreen();
  expect(screen.getByText('Bring the geometry set on Thursday')).toBeOnTheScreen();
  await fireEvent.press(screen.getByTestId('agendaDay.period.2'));
  expect(onOpenLesson).toHaveBeenCalledWith('les-71', expect.objectContaining({ period: 2 }));
  // A lesson without materials is not a button.
  expect(screen.getByTestId('agendaDay.period.1')).not.toHaveProp('accessibilityRole', 'button');
  await fireEvent.press(screen.getByTestId('agendaDay.homework.due.hw-366'));
  expect(onOpenHomework).toHaveBeenCalledWith('hw-366');
});

it('today: later-today chips, one remark heading absent, given homework', async () => {
  await renderWithProviders(<AgendaDayCard day={todayDay} />);
  expect(screen.getByText('Later today')).toBeOnTheScreen();
  expect(screen.getByLabelText('Period 3, English')).toBeOnTheScreen();
  expect(screen.getByText('Given today')).toBeOnTheScreen();
  expect(screen.getByText('Mathematics · Due Mon 23 Nov')).toBeOnTheScreen();
  expect(screen.queryByText('Teacher remark')).toBeNull();
});

it('homework badges: late hand-ins read "Submitted late"', () => {
  expect(homeworkBadge({ status: 'marked', late: true })).toEqual({ key: 'submittedLate', tone: 'warning' });
  expect(homeworkBadge({ status: 'todo', late: null })).toEqual({ key: 'todo', tone: 'info' });
});

it('signature: signed shows who and when (Beirut), unsigned asks the parent, upcoming waits', async () => {
  const { rerender } = await renderWithProviders(
    <AgendaSignature status="signed" signature={signedDay.signature ?? undefined} imageUri="data:image/png;base64,AA" />,
  );
  expect(screen.getByText('Signed by Fadi Haddad · Tue 10 Nov, 19:50')).toBeOnTheScreen();
  expect(screen.getByLabelText('Signature of Fadi Haddad')).toBeOnTheScreen();
  await rerender(<AgendaSignature status="unsigned" />);
  expect(screen.getByText('Ask your parent to sign the agenda in the parent app.')).toBeOnTheScreen();
  await rerender(<AgendaSignature status="upcoming" />);
  expect(screen.getByText('Signature opens on the day.')).toBeOnTheScreen();
});
