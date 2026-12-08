// Blueprint C13 Button: variants map to tokens, disabled/loading block presses, loading keeps the label.
import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { palette, roleThemes } from '../../../theme';
import { Button } from './Button';

it('renders a primary button on the accent with the label', async () => {
  const onPress = jest.fn();
  await renderWithProviders(<Button label="Submit" onPress={onPress} testID="sheet.submit" />);
  const button = screen.getByRole('button', { name: 'Submit' });
  expect(button).toHaveStyle({ backgroundColor: roleThemes.student.light.accent, minHeight: 56, borderRadius: 16 });
  await fireEvent.press(button);
  expect(onPress).toHaveBeenCalledTimes(1);
});

it.each([
  ['secondary', palette.light.border],
  ['inverse', roleThemes.student.light.onAccent],
  ['destructive', palette.light.dangerSoft],
] as const)('%s variant uses its fill token', async (variant, bg) => {
  await renderWithProviders(<Button label="Go" variant={variant} onPress={() => {}} />);
  expect(screen.getByRole('button', { name: 'Go' })).toHaveStyle({ backgroundColor: bg });
});

it('does not fire when disabled', async () => {
  const onPress = jest.fn();
  await renderWithProviders(<Button label="Save" disabled onPress={onPress} />);
  const button = screen.getByRole('button', { name: 'Save' });
  expect(button).toBeDisabled();
  await fireEvent.press(button);
  expect(onPress).not.toHaveBeenCalled();
});

it('shows a spinner next to the label while loading, and is busy', async () => {
  const onPress = jest.fn();
  await renderWithProviders(<Button label="Pay now" loading onPress={onPress} testID="pay" />);
  expect(screen.getByText('Pay now')).toBeOnTheScreen();
  expect(screen.getByTestId('pay.spinner')).toBeOnTheScreen();
  const button = screen.getByRole('button', { name: 'Pay now' });
  expect(button).toBeBusy();
  await fireEvent.press(button);
  expect(onPress).not.toHaveBeenCalled();
});

it('uses the dark accent in dark mode', async () => {
  await renderWithProviders(<Button label="Sign" onPress={() => {}} />, { appearance: 'dark' });
  expect(screen.getByRole('button', { name: 'Sign' })).toHaveStyle({ backgroundColor: roleThemes.student.dark.accent });
});
