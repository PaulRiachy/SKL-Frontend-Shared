// renderWithProviders (C09): theme, language and direction reach the component; the query client is shared.
import React from 'react';
import { I18nManager } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { screen } from '@testing-library/react-native';
import { useRole } from '../../hooks/useRole';
import { useLanguage } from '../../i18n/I18nProvider';
import { useTheme } from '../../theme';
import { Text } from '../../components/primitives/Text';
import { renderWithProviders } from '../renderWithProviders';

function Probe() {
  const theme = useTheme();
  const { language, isRTL } = useLanguage();
  const role = useRole();
  useQueryClient();
  return <Text testID="probe">{`${role}|${language}|${isRTL}|${theme.isDark}|${I18nManager.isRTL}`}</Text>;
}

it('defaults to student, English, light, LTR', async () => {
  const { queryClient } = await renderWithProviders(<Probe />);
  expect(screen.getByTestId('probe')).toHaveTextContent('student|en|false|false|false');
  expect(queryClient).toBeDefined();
});

it('passes role, language, appearance and direction', async () => {
  await renderWithProviders(<Probe />, { role: 'parent', language: 'ar', appearance: 'dark' });
  expect(screen.getByTestId('probe')).toHaveTextContent('parent|ar|true|true|true');
});

it('resets the direction after each test (jest.setupAfterEnv.js)', () => {
  expect(I18nManager.isRTL).toBe(false);
});

it('can wrap in a NavigationContainer', async () => {
  await renderWithProviders(<Probe />, { language: 'fr', navigation: true });
  expect(screen.getByTestId('probe')).toHaveTextContent('student|fr|false|false|false');
});
