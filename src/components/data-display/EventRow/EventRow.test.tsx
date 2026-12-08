// Blueprint C39 EventRow: date block, type label + time, press, French and Arabic.
import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { EventRow } from './EventRow';

const base = { date: '2026-11-18', type: 'meeting' as const, title: 'Parent–teacher meetings (EB9)', start: '15:00' };

it('day number, weekday, title, type and time', async () => {
  await renderWithProviders(<EventRow {...base} testID="cal.row" />);
  expect(screen.getByText('18')).toBeOnTheScreen();
  expect(screen.getByText('Wed Nov')).toBeOnTheScreen();
  expect(screen.getByTestId('cal.row.meta')).toHaveTextContent('Meeting · 15:00');
  expect(screen.getByTestId('cal.row')).toHaveAccessibleName(
    'Wednesday 18 November 2026, Parent–teacher meetings (EB9), Meeting · 15:00',
  );
});

it('pressable only with onPress', async () => {
  const onPress = jest.fn();
  await renderWithProviders(<EventRow {...base} type="deadline" onPress={onPress} testID="cal.row" />);
  await fireEvent.press(screen.getByRole('button'));
  expect(onPress).toHaveBeenCalled();
});

it('the child name for parents', async () => {
  await renderWithProviders(<EventRow date="2026-11-30" type="feeDue" title="School bus" subtitle="Omar" testID="r" />);
  expect(screen.getByTestId('r.meta')).toHaveTextContent('Fee due · Omar');
  expect(screen.queryByRole('button')).toBeNull();
});

it('French type label', async () => {
  await renderWithProviders(<EventRow {...base} type="holiday" testID="r" />, { language: 'fr' });
  expect(screen.getByTestId('r.meta')).toHaveTextContent(/^Congé · 15:00$/);
});

it('Arabic type label', async () => {
  await renderWithProviders(<EventRow {...base} type="exam" testID="r" />, { language: 'ar' });
  expect(screen.getByTestId('r.meta')).toHaveTextContent(/امتحان/);
});
