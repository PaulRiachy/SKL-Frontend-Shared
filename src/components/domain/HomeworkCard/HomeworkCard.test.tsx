// Blueprint C52 HomeworkCard: lines and badges per status (prototype hwCard / hwStatusTag), redo, press.
import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { HomeworkCard, type HomeworkCardItem } from './HomeworkCard';

const base: HomeworkCardItem = {
  homeworkId: 'hw-418',
  title: 'Factorisation problems',
  subject: 'Mathematics',
  subjectCode: 'M',
  teacher: 'Ms. Khoury',
  dueAt: '2026-11-23T05:40:00Z',
  status: 'todo',
  late: null,
  submittedAt: null,
  score: null,
  maxScore: null,
  feedback: null,
  feedbackBy: null,
  reminderSentAt: null,
  redo: null,
};
const today = '2026-11-16';

it('to do: "Due 23 Nov · in 7 days", a due badge, opens', async () => {
  const onPress = jest.fn();
  await renderWithProviders(<HomeworkCard homework={base} today={today} onPress={onPress} testID="c" />);
  expect(screen.getByText('Mathematics · Ms. Khoury')).toBeOnTheScreen();
  expect(screen.getByText('Due 23 Nov · in 7 days')).toBeOnTheScreen();
  expect(screen.getByText('Due 23 Nov')).toBeOnTheScreen();
  await fireEvent.press(screen.getByTestId('c'));
  expect(onPress).toHaveBeenCalled();
});

it('due in 2 days: weekday badge', async () => {
  await renderWithProviders(<HomeworkCard homework={{ ...base, dueAt: '2026-11-18T05:40:00Z' }} today={today} />);
  expect(screen.getByText('Due Wednesday')).toBeOnTheScreen();
  expect(screen.getByText('Due 18 Nov · in 2 days')).toBeOnTheScreen();
});

it('missing: overdue line, reminder, Missing badge', async () => {
  await renderWithProviders(
    <HomeworkCard
      homework={{ ...base, status: 'missing', dueAt: '2026-11-10T05:40:00Z', reminderSentAt: '2026-11-11T15:00:00Z' }}
      today={today}
      testID="c"
    />,
  );
  expect(screen.getByText('Missing')).toBeOnTheScreen();
  expect(screen.getByLabelText(/Overdue since 10 Nov · Reminder sent to your parent · 11 Nov/)).toBeOnTheScreen();
});

it('returned for redo: the reason', async () => {
  await renderWithProviders(
    <HomeworkCard homework={{ ...base, redo: { reason: 'Page 2 is missing.', at: '2026-11-14T09:15:00Z' } }} today={today} testID="c" />,
  );
  expect(screen.getByTestId('c.redo')).toHaveTextContent('Returned for redo: Page 2 is missing.');
});

it('submitted late and marked: handed-in line, badge, feedback', async () => {
  await renderWithProviders(
    <HomeworkCard
      homework={{
        ...base,
        status: 'marked',
        submittedAt: '2026-11-14T16:20:00Z',
        late: true,
        score: 14,
        maxScore: 20,
        feedback: 'Bon travail.',
        feedbackBy: 'Mr. Daccache',
      }}
      today={today}
      testID="c"
    />,
  );
  expect(screen.getByText('14/20')).toBeOnTheScreen();
  expect(screen.getByLabelText(/Handed in 14 Nov · late/)).toBeOnTheScreen();
  expect(screen.getByLabelText(/Feedback · Mr\. Daccache: Bon travail\.$/)).toBeOnTheScreen();
});
