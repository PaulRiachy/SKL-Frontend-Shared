// Blueprint C22 SegmentedControl: tabs with a selected state, 2 or 3 segments.
import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { SegmentedControl } from './SegmentedControl';

const segments = [
  { key: 'lesson', label: 'By lesson' },
  { key: 'revision', label: 'Revision' },
  { key: 'textbooks', label: 'Textbooks' },
];

it('selects a tab', async () => {
  const onChange = jest.fn();
  await renderWithProviders(<SegmentedControl segments={segments} value="lesson" onChange={onChange} />);
  expect(screen.getByRole('tab', { name: 'By lesson' })).toBeSelected();
  await fireEvent.press(screen.getByRole('tab', { name: 'Textbooks' }));
  expect(onChange).toHaveBeenCalledWith('textbooks');
});

it('ignores a press on the selected tab', async () => {
  const onChange = jest.fn();
  await renderWithProviders(<SegmentedControl segments={segments.slice(0, 2)} value="revision" onChange={onChange} />, {
    language: 'ar',
    appearance: 'dark',
  });
  await fireEvent.press(screen.getByTestId('segmented.revision'));
  expect(onChange).not.toHaveBeenCalled();
  expect(screen.getAllByRole('tab')).toHaveLength(2);
});
