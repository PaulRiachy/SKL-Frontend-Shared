// AppearanceSheet: marks the current choice, switches and closes.
import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { prefs } from '../../../store/mmkv';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { ToastProvider } from '../Toast';
import { AppearanceSheet } from './AppearanceSheet';

jest.mock('@gorhom/bottom-sheet', () => ({
  ...require('@gorhom/bottom-sheet/mock'),
  BottomSheetFooter: ({ children }: { children: React.ReactNode }) => children,
}));

afterEach(() => prefs.remove('appearance'));

it('marks the current appearance and stores a new one', async () => {
  const onClose = jest.fn();
  await renderWithProviders(
    <ToastProvider>
      <AppearanceSheet visible onClose={onClose} />
    </ToastProvider>,
  );
  expect(screen.getByRole('radio', { name: 'Light', checked: true })).toBeOnTheScreen();
  await fireEvent.press(screen.getByTestId('appearanceSheet.dark'));
  expect(onClose).toHaveBeenCalled();
  expect(prefs.get('appearance')).toBe('dark');
  expect(screen.getByText('Appearance: Dark')).toBeOnTheScreen();
});
