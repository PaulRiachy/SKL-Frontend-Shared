// Blueprint C43 BottomSheet: title, close button, Android back closes the sheet first.
// The gorhom library mock renders the content; presentation and gestures are native (Detox / Storybook).
import React from 'react';
import { BackHandler, Keyboard } from 'react-native';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { Text } from '../../primitives/Text';
import { BottomSheet } from './BottomSheet';
import { offsetAboveKeyboard } from './useSheetKeyboard';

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

describe('keyboard (C27)', () => {
  const scroll = { top: 100, bottom: 800 };

  it('scrolls a covered field above the keyboard, from the current offset', () => {
    // Content already scrolled by 50; the field ends at 780, the keyboard starts at 500.
    expect(offsetAboveKeyboard({ top: 730, bottom: 780 }, { top: 50, bottom: 1200 }, scroll, 500, 24)).toBe(50 + 780 + 24 - 500);
  });

  it('leaves a visible field alone, and works where the window shrank instead', () => {
    expect(offsetAboveKeyboard({ top: 300, bottom: 350 }, { top: 100, bottom: 1200 }, scroll, 500, 24)).toBeNull();
    expect(offsetAboveKeyboard({ top: 480, bottom: 530 }, { top: 100, bottom: 1200 }, { top: 100, bottom: 500 }, 500, 24)).toBe(54);
  });

  it('listens only while open', async () => {
    const add = jest.spyOn(Keyboard, 'addListener');
    const view = await renderWithProviders(
      <BottomSheet visible={false} onClose={() => {}}>
        <Text>Body</Text>
      </BottomSheet>,
    );
    expect(add).not.toHaveBeenCalled();
    await view.rerender(
      <BottomSheet visible onClose={() => {}}>
        <Text>Body</Text>
      </BottomSheet>,
    );
    expect(add.mock.calls.map(c => c[0])).toEqual(['keyboardDidShow', 'keyboardDidHide']);
    add.mockRestore();
  });
});
