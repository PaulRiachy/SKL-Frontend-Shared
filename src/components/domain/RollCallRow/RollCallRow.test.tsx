// Blueprint C67 RollCallRow: name + roll number read together, the picker named after the student, states.
import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { RollCallRow } from './RollCallRow';

const student = { studentId: 'stu-301', fullName: 'Aya Hassan', rollNumber: 3 };

it('reads the name and roll number, and changes the status', async () => {
  const onChange = jest.fn();
  await renderWithProviders(<RollCallRow student={student} value={null} onChange={onChange} />);
  expect(screen.getByLabelText('Aya Hassan, No. 3')).toBeOnTheScreen();
  expect(screen.getByLabelText('Aya Hassan, attendance')).toBeOnTheScreen();
  await fireEvent.press(screen.getByTestId('rollCallRow.stu-301.picker.late'));
  expect(onChange).toHaveBeenCalledWith('late');
});

it('changed and saved states', async () => {
  await renderWithProviders(<RollCallRow student={student} value="absent" state="changed" onChange={() => {}} />);
  expect(screen.getByTestId('rollCallRow.stu-301.changed')).toBeOnTheScreen();
  expect(screen.getByLabelText('Aya Hassan, No. 3, Not saved')).toBeOnTheScreen();
  await renderWithProviders(<RollCallRow student={student} value="present" state="saved" onChange={() => {}} />, { language: 'ar' });
  expect(screen.getByTestId('rollCallRow.stu-301.saved')).toBeOnTheScreen();
});
