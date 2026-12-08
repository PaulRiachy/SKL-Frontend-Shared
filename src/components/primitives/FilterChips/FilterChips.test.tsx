// Blueprint C21 FilterChips: single select radios, count in the name, no change on the selected chip.
import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { FilterChips } from './FilterChips';

const options = [
  { key: 'all', label: 'All' },
  { key: 'missing', label: 'Missing', count: 2 },
];

it('marks the selected chip and changes on press', async () => {
  const onChange = jest.fn();
  await renderWithProviders(<FilterChips options={options} value="all" onChange={onChange} accessibilityLabel="Filter" />);
  expect(screen.getByRole('radio', { name: 'All' })).toBeChecked();
  const missing = screen.getByRole('radio', { name: 'Missing, 2' });
  expect(missing).not.toBeChecked();
  await fireEvent.press(missing);
  expect(onChange).toHaveBeenCalledWith('missing');
});

it('does nothing when the selected chip is pressed again', async () => {
  const onChange = jest.fn();
  await renderWithProviders(<FilterChips options={options} value="all" onChange={onChange} />, { language: 'ar' });
  await fireEvent.press(screen.getByTestId('filterChips.all'));
  expect(onChange).not.toHaveBeenCalled();
});
