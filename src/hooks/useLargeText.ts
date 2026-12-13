// Large text (CONVENTIONS: layouts work at 200%). Android breaks a word mid-letter when its column is too
// narrow, so above this scale a "text · value" row stacks its end side under the text instead (C22).
import { useWindowDimensions } from 'react-native';

/** Measured on a 360 dp phone with the app's fonts: from 115% the tightest rows no longer fit side by side. */
export const LARGE_TEXT_SCALE = 1.12;
/** For layouts that only run out of room at the biggest sizes (tabs, tiles, date columns). */
export const HUGE_TEXT_SCALE = 1.4;
/** The app's text stops growing here (Text `MAX_FONT_SCALE`). */
const MAX_SCALE = 2;

export function useLargeText(above: number = LARGE_TEXT_SCALE): boolean {
  return useWindowDimensions().fontScale > above;
}

/** A fixed column that holds text (a bell time, a date) grows with the text. */
export function useTextWidth(base: number): number {
  const { fontScale } = useWindowDimensions();
  return Math.round(base * Math.min(MAX_SCALE, Math.max(1, fontScale)));
}
