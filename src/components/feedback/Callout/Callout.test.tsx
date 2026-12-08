// Blueprint C45 Callout: tones, read as one element, pressable variant.
import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { palette } from '../../../theme';
import { Callout } from './Callout';

it('static callout is read as "Title. Text" with the tone fill', async () => {
  await renderWithProviders(<Callout tone="warning" title="Signature needed" text="Sign the agenda by Friday." testID="agenda.callout" />);
  const callout = screen.getByTestId('agenda.callout');
  expect(callout).toHaveAccessibleName('Signature needed. Sign the agenda by Friday.');
  expect(callout).toHaveStyle({ backgroundColor: palette.light.warningSoft });
});

it('pressable callout is a button', async () => {
  const onPress = jest.fn();
  await renderWithProviders(<Callout tone="info" title="Fees managed by a parent" onPress={onPress} />);
  await fireEvent.press(screen.getByRole('button', { name: 'Fees managed by a parent' }));
  expect(onPress).toHaveBeenCalled();
});
