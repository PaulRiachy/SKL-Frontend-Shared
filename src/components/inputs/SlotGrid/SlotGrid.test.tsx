// Blueprint C25 SlotGrid: what can be picked, the states read aloud, the legend, columns at large text, Arabic.
import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import type { MeetingSlot } from '../../../api/types/meetings';
import { setFontScale } from '../../../test-utils/fontScale';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { SlotGrid } from './SlotGrid';

const slots: MeetingSlot[] = [
  { time: '15:00', status: 'available' },
  { time: '15:10', status: 'clash' },
  { time: '15:20', status: 'mine' },
  { time: '15:30', status: 'taken' },
  { time: '15:40', status: 'available' },
];

it('only free slots and the booked one can be pressed', async () => {
  const onSelect = jest.fn();
  await renderWithProviders(<SlotGrid slots={slots} onSelect={onSelect} testID="g" />);
  for (const { time } of slots) {
    await fireEvent.press(screen.getByTestId(`g.${time}`));
  }
  expect(onSelect.mock.calls.flat()).toEqual(['15:00', '15:20', '15:40']);
});

it('reads the state of each slot and which one is picked', async () => {
  await renderWithProviders(<SlotGrid slots={slots} value="15:40" onSelect={jest.fn()} />);
  expect(screen.getByLabelText('15:40, Available')).toBeSelected();
  expect(screen.getByLabelText('15:00, Available')).not.toBeSelected();
  expect(screen.getByLabelText('15:10, You have another meeting')).toBeDisabled();
  expect(screen.getByLabelText('15:30, Taken')).toBeDisabled();
  expect(screen.getByLabelText('15:20, Yours')).toBeEnabled();
  expect(screen.getByText('15:30')).toHaveStyle({ textDecorationLine: 'line-through' });
});

it('the legend names only the states on show', async () => {
  await renderWithProviders(<SlotGrid slots={[slots[0], slots[3]]} onSelect={jest.fn()} testID="g" />);
  const legend = screen.getByTestId('g.legend', { includeHiddenElements: true });
  expect(legend).toHaveTextContent('AvailableTaken');
});

it('disabled: nothing can be pressed', async () => {
  const onSelect = jest.fn();
  await renderWithProviders(<SlotGrid slots={slots} onSelect={onSelect} disabled testID="g" />);
  await fireEvent.press(screen.getByTestId('g.15:00'));
  expect(onSelect).not.toHaveBeenCalled();
});

it('two columns at the biggest text, Arabic', async () => {
  setFontScale(2);
  await renderWithProviders(<SlotGrid slots={slots} onSelect={jest.fn()} testID="g" />, { language: 'ar', appearance: 'dark' });
  expect(screen.getByLabelText('15:00, متاح')).toBeOnTheScreen();
  expect(screen.getByTestId('g.15:00').parent?.children).toHaveLength(2);
});
