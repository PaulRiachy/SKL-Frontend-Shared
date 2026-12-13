// Blueprint C42 ExamRow: upcoming row (countdown, press, add to calendar), done row (result + x/20), tones.
import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { ExamRow, toneFor20 } from './ExamRow';

it('upcoming: reads the summary, opens and adds to calendar', async () => {
  const onPress = jest.fn();
  const onAdd = jest.fn();
  await renderWithProviders(
    <ExamRow date="2026-11-26" subject="French" subjectCode="Fr" start="08:00" end="10:00" room="Hall A" countdown={10} state="next" onPress={onPress} onAddToCalendar={onAdd} testID="r" />,
  );
  expect(screen.getByText('in 10 d', { includeHiddenElements: true })).toBeOnTheScreen();
  const card = screen.getByLabelText(/^French, Thursday 26 November 2026, 08:00.+10:00 · Hall A, in 10 d$/);
  await fireEvent.press(card);
  expect(onPress).toHaveBeenCalled();
  await fireEvent.press(screen.getByLabelText('Add French to calendar'));
  expect(onAdd).toHaveBeenCalled();
});

it('done: result and the mark out of 20, no calendar button', async () => {
  await renderWithProviders(<ExamRow date="2026-10-23" subject="Mathematics — Test 1" subjectCode="M" state="done" result="35/40" outOf20={17.5} onAddToCalendar={jest.fn()} />);
  expect(screen.getByText('35/40')).toBeOnTheScreen();
  expect(screen.getByText('17.5/20')).toBeOnTheScreen();
  expect(screen.queryByLabelText('Add Mathematics — Test 1 to calendar')).toBeNull();
});

it('tone per mark (prototype tone20)', () => {
  expect([toneFor20(17.5), toneFor20(11), toneFor20(9)]).toEqual(['success', 'warning', 'danger']);
});
