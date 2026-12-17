// SelectField: shows the chosen label or the placeholder, opens a sheet with the options, picks one.
import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { SelectField } from './SelectField';

jest.mock('@gorhom/bottom-sheet', () => ({
  ...require('@gorhom/bottom-sheet/mock'),
  BottomSheetFooter: ({ children }: { children: React.ReactNode }) => children,
}));

const options = [
  { key: 'good', label: 'Good' },
  { key: 'pass', label: 'Pass' },
];

it('shows the placeholder, then the chosen label', async () => {
  const { rerender } = await renderWithProviders(<SelectField label="Conduct" options={options} value={null} onChange={() => {}} placeholder="Choose" />);
  expect(screen.getByTestId('selectField.value')).toHaveTextContent('Choose');
  await rerender(<SelectField label="Conduct" options={options} value="pass" onChange={() => {}} />);
  expect(screen.getByTestId('selectField.value')).toHaveTextContent('Pass');
});

it('opens the sheet and reports the pick', async () => {
  const onChange = jest.fn();
  await renderWithProviders(<SelectField label="Conduct" options={options} value="good" onChange={onChange} />);
  await fireEvent.press(screen.getByTestId('selectField'));
  expect(screen.getByRole('radio', { name: 'Good', checked: true })).toBeOnTheScreen();
  await fireEvent.press(screen.getByTestId('selectField.option.pass'));
  expect(onChange).toHaveBeenCalledWith('pass');
});

it('a read-only field is disabled and never reports a pick', async () => {
  const onChange = jest.fn();
  await renderWithProviders(<SelectField label="Conduct" options={options} value="good" onChange={onChange} readOnly />);
  expect(screen.getByTestId('selectField')).toBeDisabled();
  await fireEvent.press(screen.getByTestId('selectField'));
  expect(onChange).not.toHaveBeenCalled();
});
