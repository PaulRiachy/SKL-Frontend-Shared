// Blueprint C03 IconButton: 44 × 44 target, badge 1–99 then '99+', the count is read out.
import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { IconButton, formatBadge } from './IconButton';
import { palette } from '../../../theme/tokens';

it('is at least 44 × 44 and fires onPress', async () => {
  const onPress = jest.fn();
  await renderWithProviders(<IconButton icon="menu" accessibilityLabel="Menu" onPress={onPress} />);
  const button = screen.getByRole('button', { name: 'Menu' });
  expect(button).toHaveStyle({ minWidth: 44, minHeight: 44 });
  await fireEvent.press(button);
  expect(onPress).toHaveBeenCalled();
});

it('caps the badge at 99+ and includes the count in the label', async () => {
  await renderWithProviders(
    <IconButton icon="bell" badge={120} accessibilityLabel="Notifications" onPress={() => {}} testID="home.bell" />,
  );
  expect(screen.getByRole('button', { name: 'Notifications, 120 new' })).toBeOnTheScreen();
  expect(screen.getByText('99+', { includeHiddenElements: true })).toBeOnTheScreen();
  expect(formatBadge(7)).toBe('7');
  expect(formatBadge(99)).toBe('99');
});

it('hides the badge for 0 and shows a pill label', async () => {
  await renderWithProviders(
    <IconButton icon="book" label="EN" badge={0} accessibilityLabel="Language" onPress={() => {}} testID="lang" />,
  );
  expect(screen.getByRole('button', { name: 'Language' })).toBeOnTheScreen();
  expect(screen.getByText('EN')).toBeOnTheScreen();
  expect(screen.queryByTestId('lang.badge', { includeHiddenElements: true })).toBeNull();
});

it('is disabled when asked', async () => {
  const onPress = jest.fn();
  await renderWithProviders(<IconButton icon="search" disabled accessibilityLabel="Search" onPress={onPress} />);
  await fireEvent.press(screen.getByRole('button', { name: 'Search' }));
  expect(onPress).not.toHaveBeenCalled();
});

it('soft success and plain danger tones colour the icon and fill', async () => {
  await renderWithProviders(
    <>
      <IconButton variant="soft" tone="success" icon="phone" accessibilityLabel="Call" onPress={() => {}} testID="call" />
      <IconButton variant="plain" tone="danger" icon="x" accessibilityLabel="Remove" onPress={() => {}} testID="remove" />
    </>,
  );
  expect(screen.getByTestId('call')).toHaveStyle({ backgroundColor: palette.light.successSoft });
  expect(screen.getByTestId('remove')).not.toHaveStyle({ borderWidth: expect.anything() });
});
