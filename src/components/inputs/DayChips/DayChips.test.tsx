// Blueprint C23 DayChips: selection, today mark, a11y, RTL.
import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { DayChips } from './DayChips';

const days = [
  { date: '2026-11-16', label: 'Mon', accessibilityLabel: 'Monday 16 November' },
  { date: '2026-11-17', label: 'Tue', accessibilityLabel: 'Tuesday 17 November' },
];

it('selects another day; the selected chip does not fire', async () => {
  const onChange = jest.fn();
  await renderWithProviders(<DayChips days={days} value="2026-11-16" today="2026-11-16" onChange={onChange} testID="tt.days" />);
  await fireEvent.press(screen.getByTestId('tt.days.2026-11-16'));
  expect(onChange).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByTestId('tt.days.2026-11-17'));
  expect(onChange).toHaveBeenCalledWith('2026-11-17');
});

it('reads the full day, today and the selected state', async () => {
  await renderWithProviders(<DayChips days={days} value="2026-11-17" today="2026-11-16" onChange={jest.fn()} />);
  expect(screen.getByLabelText('Monday 16 November, Today')).not.toBeSelected();
  expect(screen.getByLabelText('Tuesday 17 November')).toBeSelected();
  expect(screen.getAllByRole('tab')).toHaveLength(2);
});

it('Arabic labels', async () => {
  await renderWithProviders(
    <DayChips days={[{ date: '2026-11-16', label: 'الاثنين' }]} value="2026-11-16" today="2026-11-16" onChange={jest.fn()} />,
    { language: 'ar' },
  );
  expect(screen.getByText('الاثنين')).toBeOnTheScreen();
  expect(screen.getByLabelText('الاثنين, اليوم')).toBeOnTheScreen();
});
