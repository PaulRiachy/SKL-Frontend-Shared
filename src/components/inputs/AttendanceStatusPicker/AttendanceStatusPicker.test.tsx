// Blueprint C26 AttendanceStatusPicker: radio pills, letters per language, the late stepper and its bounds.
import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { AttendanceStatusPicker } from './AttendanceStatusPicker';

it('reads each pill by name and reports the choice', async () => {
  const onChange = jest.fn();
  await renderWithProviders(<AttendanceStatusPicker value="present" onChange={onChange} />);
  expect(screen.getByText('P')).toBeOnTheScreen();
  expect(screen.getByRole('radio', { name: 'Present' })).toBeChecked();
  expect(screen.getByRole('radio', { name: 'Absent' })).not.toBeChecked();
  await fireEvent.press(screen.getByTestId('attendancePicker.absent'));
  expect(onChange).toHaveBeenCalledWith('absent');
  await fireEvent.press(screen.getByTestId('attendancePicker.present'));
  expect(onChange).toHaveBeenCalledTimes(1);
});

it('French and Arabic letters', async () => {
  await renderWithProviders(<AttendanceStatusPicker value={null} onChange={() => {}} />, { language: 'fr' });
  expect(screen.getByText('R')).toBeOnTheScreen();
  await renderWithProviders(<AttendanceStatusPicker value={null} onChange={() => {}} />, { language: 'ar' });
  expect(screen.getByText('غ')).toBeOnTheScreen();
});

it('late shows the minutes stepper, clamped to 1–60', async () => {
  const onMinutes = jest.fn();
  await renderWithProviders(<AttendanceStatusPicker value="late" minutesLate={60} onChange={() => {}} onMinutesLateChange={onMinutes} />);
  expect(screen.getByText('60 min late')).toBeOnTheScreen();
  expect(screen.getByTestId('attendancePicker.plus')).toBeDisabled();
  await fireEvent.press(screen.getByTestId('attendancePicker.minus'));
  expect(onMinutes).toHaveBeenCalledWith(59);
});

it('no stepper for other statuses or without a minutes handler', async () => {
  await renderWithProviders(<AttendanceStatusPicker value="late" onChange={() => {}} />);
  expect(screen.queryByTestId('attendancePicker.stepper')).toBeNull();
  await renderWithProviders(<AttendanceStatusPicker value="absent" onChange={() => {}} onMinutesLateChange={() => {}} />);
  expect(screen.queryByTestId('attendancePicker.stepper')).toBeNull();
});
