// Blueprint C30 SubjectAvatar: CMS colour wins, readable code colour (ADR-015), sizes, code not mirrored.
import React from 'react';
import { screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { onSubject, onSubjectDark, subjectColors } from '../../../theme';
import { SubjectAvatar } from './SubjectAvatar';

it('uses the known subject colour and white text where it reads', async () => {
  await renderWithProviders(<SubjectAvatar code="Ar" accessibilityLabel="Arabic" testID="a" />);
  expect(screen.getByRole('image', { name: 'Arabic' })).toHaveStyle({ backgroundColor: subjectColors.Ar, width: 40 });
  expect(screen.getByText('Ar', { includeHiddenElements: true })).toHaveStyle({ color: onSubject, writingDirection: 'ltr' });
});

it('switches to dark text on light subject colours', async () => {
  await renderWithProviders(<SubjectAvatar code="Hi" size={48} testID="h" />);
  expect(screen.getByTestId('h', { includeHiddenElements: true })).toHaveStyle({ width: 48, height: 48 });
  expect(screen.getByText('Hi', { includeHiddenElements: true })).toHaveStyle({ color: onSubjectDark });
});

it('is decorative unless it names the subject (C22)', async () => {
  await renderWithProviders(<SubjectAvatar code="M" testID="d" />);
  expect(screen.queryByTestId('d')).toBeNull();
  expect(screen.queryByRole('image')).toBeNull();
});

it('prefers the CMS colour and keeps Latin script in Arabic', async () => {
  await renderWithProviders(<SubjectAvatar code="M" color={subjectColors.Fr} size={32} testID="m" />, { language: 'ar' });
  expect(screen.getByTestId('m', { includeHiddenElements: true })).toHaveStyle({ backgroundColor: subjectColors.Fr, width: 32, borderRadius: 8 });
  expect(screen.getByText('M', { includeHiddenElements: true })).toHaveStyle({ fontFamily: 'PlusJakartaSans-ExtraBold' });
});
