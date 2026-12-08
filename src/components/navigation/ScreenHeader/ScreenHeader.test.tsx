// Blueprint C01 ScreenHeader: menu / back, subtitle, actions, testIDs, RTL back arrow, scrolled shadow.
import React from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { i18n } from '../../../i18n';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { directionalIcons } from '../../primitives/Icon/iconMap';
import { palette, radius, roleThemes } from '../../../theme';
import { ScreenHeader } from './ScreenHeader';

it('shows the title as a header and the menu button', async () => {
  const onLeading = jest.fn();
  await renderWithProviders(<ScreenHeader screen="grades" title="Grades" subtitle="Term 1" onLeading={onLeading} />);
  expect(screen.getByRole('header', { name: 'Grades' })).toBeOnTheScreen();
  expect(screen.getByText('Term 1')).toBeOnTheScreen();
  await fireEvent.press(screen.getByTestId('grades.menu'));
  expect(onLeading).toHaveBeenCalled();
  expect(screen.getByRole('button', { name: 'Open menu' })).toBeOnTheScreen();
});

it('back variant: labelled Back in the active language and goes back', async () => {
  const onLeading = jest.fn();
  await renderWithProviders(<ScreenHeader screen="detail" title="تفاصيل" leading="back" onLeading={onLeading} />, {
    language: 'ar',
  });
  const back = screen.getByTestId('detail.back');
  expect(back).toHaveAccessibleName(i18n.t('common.back'));
  await fireEvent.press(back);
  expect(onLeading).toHaveBeenCalled();
  // The arrow itself mirrors in RTL through Icon (`arrow-left` is a direction icon, see Icon.test).
  expect(directionalIcons.has('arrow-left')).toBe(true);
});

it('renders actions and no leading button for "none"', async () => {
  const onSearch = jest.fn();
  await renderWithProviders(
    <ScreenHeader
      screen="messages"
      title="Messages"
      leading="none"
      actions={[{ icon: 'search', accessibilityLabel: 'Search', onPress: onSearch, testID: 'messages.search' }]}
    />,
  );
  expect(screen.queryByTestId('messages.menu')).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Search' }));
  expect(onSearch).toHaveBeenCalled();
});

it('adds the header shadow when scrolled', async () => {
  await renderWithProviders(<ScreenHeader screen="home" title="Home" scrolled onLeading={() => {}} />);
  expect(screen.getByTestId('home.header')).toHaveStyle({ elevation: 4 });
});

it('dark mode: a floating accent card with a white title and a white translucent button (ADR-018)', async () => {
  await renderWithProviders(<ScreenHeader screen="hw" title="Homework" onLeading={() => {}} />, { appearance: 'dark' });
  const card = screen.getByTestId('hw.header');
  expect(card).toHaveStyle({
    backgroundColor: roleThemes.student.light.accent,
    borderBottomStartRadius: radius.card,
    borderBottomEndRadius: radius.card,
  });
  expect(card).not.toHaveStyle({ borderRadius: radius.card });
  expect(screen.getByTestId('hw.title')).toHaveStyle({ color: roleThemes.student.dark.onAccentFill });
  expect(screen.getByTestId('hw.menu')).toHaveStyle({ backgroundColor: palette.dark.translucentOnAccent });
  expect(palette.dark.translucentOnAccent).toBe(palette.light.translucentOnAccent);
});
