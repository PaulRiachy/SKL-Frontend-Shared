// "For {child}" and "Recent activity" rows (#04 parent): server text as sent, links only to keys the app has.
import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import type { ForChildItem, RecentActivityItem } from '../../../api/types/home';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { ForChildList } from './ForChildList';
import { RecentActivityList } from './RecentActivityList';

const exam = (date: string): ForChildItem => ({ type: 'nextExam', title: 'French exam', detail: 'Hall A', date, count: null });

it.each([
  ['2026-11-26', 'Hall A · in 10 d'],
  ['2026-11-16', 'Hall A · today'],
  ['2026-11-12', 'Hall A'],
])('next exam on %s reads "%s"', async (date, text) => {
  await renderWithProviders(<ForChildList items={[exam(date)]} today="2026-11-16" canOpen={() => true} onOpen={() => {}} />);
  expect(screen.getByText(text)).toBeOnTheScreen();
});

it('Arabic: the countdown uses the right plural and stays in one piece', async () => {
  await renderWithProviders(<ForChildList items={[exam('2026-11-30')]} today="2026-11-16" canOpen={() => true} onOpen={() => {}} />, {
    language: 'ar',
  });
  expect(screen.getByText(/\u206814 يومًا\u2069/)).toBeOnTheScreen();
});

it('opens the module of the row, with its count', async () => {
  const onOpen = jest.fn();
  const items: ForChildItem[] = [{ type: 'permissionSlip', title: 'Slip to sign', detail: null, date: null, count: 2 }];
  await renderWithProviders(<ForChildList items={items} today="2026-11-16" canOpen={k => k === 'slips'} onOpen={onOpen} />);
  await fireEvent.press(screen.getByRole('button', { name: 'Slip to sign, 2' }));
  expect(onOpen).toHaveBeenCalledWith('slips');
});

it('a type from a newer server still shows, without a link', async () => {
  const items = [{ type: 'busChange', title: 'Bus route changed', detail: null, date: null, count: null }] as unknown as ForChildItem[];
  await renderWithProviders(<ForChildList items={items} today="2026-11-16" canOpen={k => k === 'home'} onOpen={() => {}} />);
  expect(screen.getByText('Bus route changed')).toBeOnTheScreen();
  expect(screen.queryByRole('button')).toBeNull();
});

it('recent activity says how long ago and opens its module', async () => {
  const onOpen = jest.fn();
  const items: RecentActivityItem[] = [{ type: 'grade', title: 'Quiz · 18/20', at: '2026-11-16T07:00:00Z' }];
  await renderWithProviders(
    <RecentActivityList items={items} now={new Date('2026-11-16T07:41:00Z')} canOpen={() => true} onOpen={onOpen} />,
  );
  expect(screen.getByText('41 min ago')).toBeOnTheScreen();
  await fireEvent.press(screen.getByTestId('home.recent.0'));
  expect(onOpen).toHaveBeenCalledWith('grades');
});
