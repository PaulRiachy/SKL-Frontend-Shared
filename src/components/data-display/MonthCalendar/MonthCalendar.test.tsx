// Blueprint C38 MonthCalendar: Monday-first grid, dots (max 3), select / clear, month change, a11y, Arabic.
import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { MonthCalendar } from './MonthCalendar';

const props = {
  month: '2026-11',
  today: '2026-11-16',
  value: null,
  eventsByDate: { '2026-11-18': ['deadline', 'meeting', 'deadline'], '2026-11-27': ['exam', 'event', 'holiday', 'meeting'] } as const,
};

async function render(over: Partial<React.ComponentProps<typeof MonthCalendar>> = {}, language?: 'en' | 'fr' | 'ar') {
  const onChange = jest.fn();
  const onMonthChange = jest.fn();
  const view = await renderWithProviders(
    <MonthCalendar
      {...props}
      onChange={onChange}
      onMonthChange={onMonthChange}
      testID="cal"
      {...over}
    />,
    language ? { language } : undefined,
  );
  return { view, onChange, onMonthChange };
}

it('title, Monday-first initials and 30 days', async () => {
  await render();
  expect(screen.getByTestId('cal.title')).toHaveTextContent('November 2026');
  // The initials row is hidden from screen readers (each cell reads its full date).
  const hidden = { includeHiddenElements: true };
  expect(screen.getAllByText('M', hidden)).toHaveLength(1);
  expect(screen.getAllByText('S', hidden)).toHaveLength(2);
  expect(screen.queryByText('M')).toBeNull();
  expect(screen.getByTestId('cal.day.2026-11-01')).toBeOnTheScreen();
  expect(screen.getByTestId('cal.day.2026-11-30')).toBeOnTheScreen();
  expect(screen.queryByTestId('cal.day.2026-12-01')).toBeNull();
});

it('reads the day, today and the number of event types; at most 3 dots', async () => {
  await render();
  expect(screen.getByLabelText('Monday 16 November 2026, Today')).toBeOnTheScreen();
  expect(screen.getByLabelText('Wednesday 18 November 2026, events: 3')).toBeOnTheScreen();
  expect(screen.getByTestId('cal.dots.2026-11-18').children).toHaveLength(2);
  expect(screen.getByTestId('cal.dots.2026-11-27').children).toHaveLength(3);
  expect(screen.queryByTestId('cal.dots.2026-11-16')).toBeNull();
});

it('selects a day', async () => {
  const { onChange } = await render();
  await fireEvent.press(screen.getByTestId('cal.day.2026-11-18'));
  expect(onChange).toHaveBeenLastCalledWith('2026-11-18');
});

it('a second tap on the selected day clears it', async () => {
  const { onChange } = await render({ value: '2026-11-18' });
  expect(screen.getByTestId('cal.day.2026-11-18')).toBeSelected();
  await fireEvent.press(screen.getByTestId('cal.day.2026-11-18'));
  expect(onChange).toHaveBeenLastCalledWith(null);
});

it('prev / next month', async () => {
  const { onMonthChange } = await render();
  await fireEvent.press(screen.getByLabelText('Next month'));
  expect(onMonthChange).toHaveBeenLastCalledWith(1);
  await fireEvent.press(screen.getByLabelText('Previous month'));
  expect(onMonthChange).toHaveBeenLastCalledWith(-1);
});

it('Arabic: Levantine month and Arabic initials', async () => {
  await render({}, 'ar');
  expect(screen.getByTestId('cal.title')).toHaveTextContent(/تشرين الثاني/);
  expect(screen.getByText('ن', { includeHiddenElements: true })).toBeOnTheScreen();
});
