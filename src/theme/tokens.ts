// Design tokens (Blueprint §2.2 and §2.4). The only place, with roleThemes.ts, where hex values live.
// Values the blueprint does not give (…Soft tints) are derived and recorded in DECISIONS.md ADR-009:
//   light Soft = status colour at 12 % over light surface, dark Soft = status colour at 18 % over dark surface.

export type Appearance = 'light' | 'dark';

export interface Palette {
  bg: string;
  surface: string;
  text: string;
  textMuted: string;
  border: string;
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  danger: string;
  dangerSoft: string;
  info: string;
  infoSoft: string;
}

export const palette: Record<Appearance, Palette> = {
  light: {
    bg: '#F3F6F6',
    surface: '#FFFFFF',
    text: '#16202A',
    textMuted: '#6B7680',
    border: '#E5EAEE',
    success: '#1F9D55',
    successSoft: '#E4F3EB',
    warning: '#C7781A',
    warningSoft: '#F8EFE4',
    danger: '#D64545',
    dangerSoft: '#FAE9E9',
    info: '#1D6FB8',
    infoSoft: '#E4EEF6',
  },
  dark: {
    bg: '#0F1417',
    surface: '#1A2126',
    text: '#EEF2F4',
    textMuted: '#9AA6B0',
    border: '#2A333A',
    success: '#3DBE75',
    successSoft: '#203D34',
    warning: '#E39A3E',
    warningSoft: '#3E372A',
    danger: '#F06A6A',
    dangerSoft: '#412E32',
    info: '#5AA2E6',
    infoSoft: '#263849',
  },
};

/** Shadow colour for elevation (light only; dark uses borders). */
export const shadowColor = '#000000';

/** Spacing scale 4 · 8 · 12 · 16 · 20 · 24 · 32. Index with space[1]…space[7]. */
export const space = {
  0: 0,
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  7: 32,
  screenPadding: 16,
  cardPadding: 16,
} as const;
export type Space = typeof space;

export const radius = {
  badge: 8,
  input: 12,
  button: 16,
  card: 20,
  sheet: 28,
  pill: 999,
} as const;
export type Radius = typeof radius;

export interface ElevationStyle {
  shadowColor?: string;
  shadowOffset?: { width: number; height: number };
  shadowOpacity?: number;
  shadowRadius?: number;
  elevation?: number;
  borderWidth?: number;
  borderColor?: string;
}

export type ElevationLevel = 'card' | 'header' | 'sheet';

/** Blueprint §2.4: card y2 blur8 6 % · header y4 blur12 10 % · sheet y−4 blur24 16 %. */
const shadowSpec: Record<ElevationLevel, { y: number; blur: number; opacity: number; android: number }> = {
  card: { y: 2, blur: 8, opacity: 0.06, android: 2 },
  header: { y: 4, blur: 12, opacity: 0.1, android: 4 },
  sheet: { y: -4, blur: 24, opacity: 0.16, android: 12 },
};

/** In dark mode, borders replace shadows (Blueprint §2.4, §2.7). */
export function makeElevation(mode: Appearance): Record<ElevationLevel, ElevationStyle> {
  const out = {} as Record<ElevationLevel, ElevationStyle>;
  (Object.keys(shadowSpec) as ElevationLevel[]).forEach(level => {
    const s = shadowSpec[level];
    out[level] =
      mode === 'dark'
        ? { borderWidth: 1, borderColor: palette.dark.border }
        : {
            shadowColor,
            shadowOffset: { width: 0, height: s.y },
            shadowOpacity: s.opacity,
            shadowRadius: s.blur / 2,
            elevation: s.android,
          };
  });
  return out;
}

/** Blueprint §2.5 motion. */
export const motion = {
  press: 200,
  sheet: 280,
  skeletonPulse: 1200,
  skeletonDelay: 300,
} as const;

export const layout = {
  minTouch: 44,
  maxContentWidth: 600,
  iconSize: 24,
  iconStroke: 1.75,
  /** Pressed / busy feedback on filled buttons (ADR-009: the blueprint gives no value). */
  pressedOpacity: 0.8,
} as const;
