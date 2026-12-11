// Blueprint C02 HomeHero: header-level greeting, language/bell/menu buttons, identity card, KPI grid, loading.
import React from 'react';
import { act } from 'react';
import { StyleSheet } from 'react-native';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { HomeHero, type HomeHeroProps } from './HomeHero';

const base: HomeHeroProps = {
  date: 'Monday, 16 November',
  greeting: 'Hi, Omar',
  subtitle: 'EB9 B · Brevet class',
  identity: { initials: 'OH', name: 'Omar Haddad', line2: 'EB9 B · ARZ-S-1041', actionLabel: 'Profile', onAction: jest.fn() },
  kpis: [
    { value: '15.4', unit: '/20', label: '1st term average' },
    { value: 3, label: 'Homework due' },
  ],
  onLanguage: jest.fn(),
  languageLabel: 'EN',
  onBell: jest.fn(),
};

it('shows the greeting as a header and the KPI tiles', async () => {
  await renderWithProviders(<HomeHero {...base} />);
  expect(screen.getByRole('header', { name: 'Hi, Omar' })).toBeOnTheScreen();
  expect(screen.getByText('Monday, 16 November')).toBeOnTheScreen();
  expect(screen.getByLabelText('1st term average: 15.4/20')).toBeOnTheScreen();
  expect(screen.getByLabelText('Homework due: 3')).toBeOnTheScreen();
  expect(screen.getByTestId('home.hero.cedar', { includeHiddenElements: true })).toBeTruthy();
});

it('wires menu, language and bell (with the unread count)', async () => {
  const onMenu = jest.fn();
  const onLanguage = jest.fn();
  const onBell = jest.fn();
  await renderWithProviders(<HomeHero {...base} onMenu={onMenu} onLanguage={onLanguage} onBell={onBell} badge={2} />);
  await fireEvent.press(screen.getByRole('button', { name: 'Open menu' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Change language, current: EN' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Notifications, 2 new' }));
  expect(onMenu).toHaveBeenCalled();
  expect(onLanguage).toHaveBeenCalled();
  expect(onBell).toHaveBeenCalled();
});

it('lays 4 teacher KPIs out as 2 rows of 2', async () => {
  const kpis = ['Classes today', 'Students', 'To grade', 'New messages'].map((label, i) => ({ value: i + 1, label }));
  await renderWithProviders(<HomeHero {...base} kpis={kpis} />, { role: 'teacher', language: 'ar' });
  for (let i = 0; i < 4; i++) {
    expect(screen.getByTestId(`home.hero.kpi.${i}`)).toBeOnTheScreen();
  }
  expect(screen.getByTestId('home.hero.kpi.0').parent?.parent).toBe(screen.getByTestId('home.hero.kpi.1').parent?.parent);
});

it('renders without KPIs (parent: they sit under the hero)', async () => {
  await renderWithProviders(<HomeHero {...base} kpis={undefined} />, { role: 'parent' });
  expect(screen.queryByTestId('home.hero.kpi.0')).toBeNull();
});

describe('loading', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('shows busy KPI tiles', async () => {
    await renderWithProviders(<HomeHero {...base} kpis={[]} loading />);
    await act(async () => {
      jest.advanceTimersByTime(300);
    });
    expect(screen.getByTestId('home.hero.kpi.0')).toBeBusy();
    expect(screen.getByTestId('home.hero.kpi.1')).toBeBusy();
  });
});

describe.each(['en', 'ar'] as const)('top row alignment (%s)', language => {
  it('the menu button is top-aligned like the language + bell group (same level)', async () => {
    await renderWithProviders(<HomeHero {...base} />, { language });
    const alignOf = (node: unknown) => StyleSheet.flatten((node as { props: { style: Parameters<typeof StyleSheet.flatten>[0] } }).props.style)?.alignSelf;
    // Walk up to the nearest View that sets alignSelf.
    const align = (id: string) => {
      let n: unknown = screen.getByTestId(id);
      while (n && !alignOf(n)) {
        n = (n as { parent: unknown }).parent;
      }
      return alignOf(n);
    };
    expect(align('home.hero.menu')).toBe('flex-start');
    expect(align('home.hero.bell')).toBe('flex-start');
    expect(align('home.hero.language')).toBe('flex-start');
  });
});
