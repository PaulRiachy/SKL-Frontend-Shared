// Blueprint C05 QuickAccessGrid: pages of columns × rows, dots for 2+ pages, badges, CMS icons, loading.
import React from 'react';
import { act } from 'react';
import { fireEvent, screen } from '@testing-library/react-native';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { QuickAccessGrid, type QuickAccessItem } from './QuickAccessGrid';

const items: QuickAccessItem[] = Array.from({ length: 10 }, (_, i) => ({
  key: `k${i}`,
  icon: i === 0 ? 'no-such-icon' : 'book',
  label: `Tile ${i}`,
  badge: i === 1 ? 2 : undefined,
}));

async function layOut() {
  await act(async () => {
    screen.getByTestId('home.quickAccess').props.onLayout({ nativeEvent: { layout: { width: 320, height: 200, x: 0, y: 0 } } });
  });
}

it('pages 10 tiles into 8 + 2 with two dots', async () => {
  await renderWithProviders(<QuickAccessGrid items={items} onPress={() => {}} />);
  await layOut();
  expect(screen.getByTestId('home.quickAccess.page.0')).toBeOnTheScreen();
  expect(screen.getByTestId('home.quickAccess.dot.1')).toBeOnTheScreen();
  expect(screen.getByLabelText('Page 1 of 2')).toBeOnTheScreen();
});

it('hides the dots on a single page', async () => {
  await renderWithProviders(<QuickAccessGrid items={items.slice(0, 8)} onPress={() => {}} />);
  await layOut();
  expect(screen.queryByTestId('home.quickAccess.dots')).toBeNull();
});

it('presses a tile by key and reads its badge', async () => {
  const onPress = jest.fn();
  await renderWithProviders(<QuickAccessGrid items={items} onPress={onPress} />, { language: 'ar' });
  await layOut();
  const tile = screen.getByTestId('home.quickAccess.tile.k1');
  expect(tile).toHaveAccessibleName(/Tile 1/);
  await fireEvent.press(tile);
  expect(onPress).toHaveBeenCalledWith('k1');
  expect(screen.getByTestId('home.quickAccess.badge.k1', { includeHiddenElements: true })).toBeTruthy();
  // Unknown CMS icon still renders (fallback dot).
  expect(screen.getByTestId('home.quickAccess.tile.k0')).toBeOnTheScreen();
});

it('moves the active dot when the pager scrolls', async () => {
  await renderWithProviders(<QuickAccessGrid items={items} onPress={() => {}} />);
  await layOut();
  await fireEvent.scroll(screen.getByTestId('home.quickAccess.pager'), {
    nativeEvent: { contentOffset: { x: 320, y: 0 }, contentSize: { width: 640, height: 200 }, layoutMeasurement: { width: 320, height: 200 } },
  });
  expect(screen.getByLabelText('Page 2 of 2')).toBeOnTheScreen();
});

it('Android RTL: the offset runs from the left, so the first page is the last offset', async () => {
  const { Platform } = require('react-native');
  const os = jest.replaceProperty(Platform, 'OS', 'android');
  try {
    await renderWithProviders(<QuickAccessGrid items={items} onPress={() => {}} />, { language: 'ar' });
    await layOut();
    const scrollTo = (x: number) =>
      fireEvent.scroll(screen.getByTestId('home.quickAccess.pager'), {
        nativeEvent: { contentOffset: { x, y: 0 }, contentSize: { width: 640, height: 200 }, layoutMeasurement: { width: 320, height: 200 } },
      });
    const activeDot = () =>
      [0, 1].find(i => screen.getByTestId(`home.quickAccess.dot.${i}`, { includeHiddenElements: true }).props.style.width === 18);
    await scrollTo(320); // the right part: page 1 in RTL
    expect(activeDot()).toBe(0);
    await scrollTo(0); // the left part: page 2
    expect(activeDot()).toBe(1);
  } finally {
    os.restore();
  }
});

describe('loading', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('is busy, bones after 300 ms', async () => {
    await renderWithProviders(<QuickAccessGrid items={[]} onPress={() => {}} loading />);
    const box = screen.getByTestId('home.quickAccess.loading');
    expect(box).toBeBusy();
    expect(box.children).toHaveLength(0);
    await act(async () => {
      jest.advanceTimersByTime(300);
    });
    expect(screen.getByTestId('home.quickAccess.loading').children.length).toBeGreaterThan(0);
  });
});
