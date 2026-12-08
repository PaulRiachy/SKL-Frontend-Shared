// Blueprint C33 Card: plain shadow (border in dark), tints, status bar on the start side, pressable.
import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { palette } from '../../../theme';
import { Text } from '../Text';
import { Card } from './Card';

it('plain: surface, radius 20, shadow in light and border in dark', async () => {
  await renderWithProviders(
    <Card testID="card">
      <Text>News</Text>
    </Card>,
  );
  expect(screen.getByTestId('card')).toHaveStyle({ backgroundColor: palette.light.surface, borderRadius: 20, shadowOpacity: 0.06 });
  await renderWithProviders(<Card testID="dark"><Text>News</Text></Card>, { appearance: 'dark' });
  expect(screen.getByTestId('dark')).toHaveStyle({ borderWidth: 1, borderColor: palette.dark.border });
});

it('tinted tones and the status bar', async () => {
  await renderWithProviders(
    <Card tone="danger" statusBar="danger" testID="missing">
      <Text>Missing</Text>
    </Card>,
  );
  expect(screen.getByTestId('missing')).toHaveStyle({ backgroundColor: palette.light.dangerSoft });
  expect(screen.getByTestId('missing.statusBar')).toHaveStyle({ start: 0, backgroundColor: palette.light.danger });
});

it('is a button only when onPress is given', async () => {
  const onPress = jest.fn();
  await renderWithProviders(
    <>
      <Card testID="static"><Text>Static</Text></Card>
      <Card onPress={onPress} accessibilityLabel="Open news"><Text>Tap</Text></Card>
    </>,
  );
  expect(screen.queryAllByRole('button')).toHaveLength(1);
  await fireEvent.press(screen.getByRole('button', { name: 'Open news' }));
  expect(onPress).toHaveBeenCalled();
});
