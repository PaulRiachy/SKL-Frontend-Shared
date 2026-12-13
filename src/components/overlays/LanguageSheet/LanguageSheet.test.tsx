// LanguageSheet: lists the three languages in their own names, marks the current one, switches.
import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { LanguageSheet } from './LanguageSheet';

jest.mock('@gorhom/bottom-sheet', () => ({
  ...require('@gorhom/bottom-sheet/mock'),
  BottomSheetFooter: ({ children }: { children: React.ReactNode }) => children,
}));

it('lists the languages and marks the current one', async () => {
  await renderWithProviders(<LanguageSheet visible onClose={() => {}} />);
  expect(screen.getByRole('radio', { name: 'English', checked: true })).toBeOnTheScreen();
  expect(screen.getByText('العربية')).toBeOnTheScreen();
  expect(screen.getByText('Français')).toBeOnTheScreen();
});

it('closes and switches on a press', async () => {
  const onClose = jest.fn();
  await renderWithProviders(<LanguageSheet visible onClose={onClose} />);
  await fireEvent.press(screen.getByTestId('languageSheet.fr'));
  expect(onClose).toHaveBeenCalled();
  expect(await screen.findByText('Langue')).toBeOnTheScreen();
});

it('Arabic layout: English and French rows stay left-to-right', async () => {
  await renderWithProviders(<LanguageSheet visible onClose={() => {}} />, { language: 'ar' });
  expect(screen.getByTestId('languageSheet.en.row')).toHaveStyle({ direction: 'ltr' });
  expect(screen.getByTestId('languageSheet.fr.row')).toHaveStyle({ direction: 'ltr' });
  expect(screen.getByTestId('languageSheet.ar.row')).not.toHaveStyle({ direction: 'ltr' });
});
