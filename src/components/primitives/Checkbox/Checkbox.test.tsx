// Blueprint C17 Checkbox: role and state, toggles with a light haptic, checkmark never mirrored.
import React from 'react';
import HapticFeedback from 'react-native-haptic-feedback';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { Checkbox } from './Checkbox';

const trigger = HapticFeedback.trigger as jest.Mock;
beforeEach(() => trigger.mockClear());

it('reports the next value with a light haptic', async () => {
  const onChange = jest.fn();
  await renderWithProviders(<Checkbox checked={false} label="I have read today's agenda" onChange={onChange} />);
  const box = screen.getByRole('checkbox', { name: "I have read today's agenda" });
  expect(box).not.toBeChecked();
  await fireEvent.press(box);
  expect(onChange).toHaveBeenCalledWith(true);
  expect(trigger).toHaveBeenCalledWith('impactLight', expect.anything());
});

it('checked: the checkmark is not mirrored in RTL', async () => {
  await renderWithProviders(<Checkbox checked label="قرأت" onChange={() => {}} testID="c" />, { language: 'ar' });
  expect(screen.getByRole('checkbox')).toBeChecked();
  expect(screen.getByTestId('c.check', { includeHiddenElements: true })).not.toHaveStyle({ transform: [{ scaleX: -1 }] });
});

it('does nothing when disabled', async () => {
  const onChange = jest.fn();
  await renderWithProviders(<Checkbox checked={false} label="Consent" disabled onChange={onChange} />);
  await fireEvent.press(screen.getByRole('checkbox', { name: 'Consent' }));
  expect(onChange).not.toHaveBeenCalled();
});
