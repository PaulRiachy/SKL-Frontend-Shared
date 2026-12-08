// Blueprint C43 BottomSheet: title, close button, Android back closes the sheet first.
// The gorhom library mock renders the content; presentation and gestures are native (Detox / Storybook).
import React from 'react';
import { BackHandler } from 'react-native';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { Text } from '../../primitives/Text';
import { BottomSheet } from './BottomSheet';

jest.mock('@gorhom/bottom-sheet', () => ({
  ...require('@gorhom/bottom-sheet/mock'),
  BottomSheetFooter: ({ children }: { children: React.ReactNode }) => children,
}));

type BackListener = () => boolean;

it('shows the title and closes from the close button', async () => {
  const onClose = jest.fn();
  await renderWithProviders(
    <BottomSheet visible onClose={onClose} title="Homework" testID="hw.sheet">
      <Text>Read chapter 3</Text>
    </BottomSheet>,
  );
  expect(screen.getByTestId('hw.sheet.title')).toHaveTextContent('Homework');
  expect(screen.getByText('Read chapter 3')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Close' }));
  expect(onClose).toHaveBeenCalled();
});

it('Android back closes an open sheet and is handled', async () => {
  const listeners: BackListener[] = [];
  const spy = jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_e, l) => {
    listeners.push(l as BackListener);
    return { remove: jest.fn() };
  });
  const onClose = jest.fn();
  await renderWithProviders(
    <BottomSheet visible onClose={onClose} title="Excuse">
      <Text>Body</Text>
    </BottomSheet>,
  );
  expect(listeners).toHaveLength(1);
  expect(listeners[0]()).toBe(true);
  expect(onClose).toHaveBeenCalled();
  spy.mockRestore();
});

it('does not listen for back while closed', async () => {
  const spy = jest.spyOn(BackHandler, 'addEventListener');
  await renderWithProviders(
    <BottomSheet visible={false} onClose={() => {}}>
      <Text>Body</Text>
    </BottomSheet>,
  );
  expect(spy).not.toHaveBeenCalled();
  spy.mockRestore();
});
