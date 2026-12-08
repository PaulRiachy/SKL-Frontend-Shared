// Blueprint C24 WeekStrip: selection, status dots, today, arrows, legend count, a11y.
import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { WeekStrip } from './WeekStrip';

const statusByDate = {
  '2026-11-09': 'signed',
  '2026-11-10': 'signed',
  '2026-11-11': 'signed',
  '2026-11-12': 'signed',
  '2026-11-13': 'unsigned',
} as const;

it('selects another day, shows each status dot and the signed count', async () => {
  const onChange = jest.fn();
  await renderWithProviders(
    <WeekStrip weekOf="2026-11-09" value="2026-11-10" statusByDate={statusByDate} onChange={onChange} testID="ws" />,
  );
  expect(screen.getByTestId('ws.2026-11-13.dot.unsigned', { includeHiddenElements: true })).toBeTruthy();
  expect(screen.getByTestId('ws.2026-11-09.dot.signed', { includeHiddenElements: true })).toBeTruthy();
  expect(screen.getByText('Signed 4/5')).toBeOnTheScreen();
  await fireEvent.press(screen.getByTestId('ws.2026-11-10'));
  expect(onChange).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByTestId('ws.2026-11-13'));
  expect(onChange).toHaveBeenCalledWith('2026-11-13');
});

it('reads the full date, today and the status; arrows call back', async () => {
  const prev = jest.fn();
  const next = jest.fn();
  await renderWithProviders(
    <WeekStrip
      weekOf="2026-11-16"
      value="2026-11-16"
      today="2026-11-16"
      statusByDate={{ '2026-11-16': 'unsigned', '2026-11-17': 'upcoming' }}
      onChange={jest.fn()}
      onPrevWeek={prev}
      onNextWeek={next}
    />,
  );
  expect(screen.getByLabelText('Monday 16 November 2026, Today, Not signed yet')).toBeSelected();
  expect(screen.getByLabelText('Tuesday 17 November 2026, Upcoming')).not.toBeSelected();
  expect(screen.getByText('Signed 0/1')).toBeOnTheScreen();
  await fireEvent.press(screen.getByLabelText('Previous week'));
  await fireEvent.press(screen.getByLabelText('Next week'));
  expect(prev).toHaveBeenCalledTimes(1);
  expect(next).toHaveBeenCalledTimes(1);
});

it('Arabic: full weekday names and translated legend', async () => {
  await renderWithProviders(
    <WeekStrip weekOf="2026-11-16" value="2026-11-16" statusByDate={{ '2026-11-16': 'signed' }} onChange={jest.fn()} />,
    { language: 'ar' },
  );
  expect(screen.getByText('الاثنين')).toBeOnTheScreen();
  expect(screen.getAllByText('موقَّع').length).toBeGreaterThan(0);
});
