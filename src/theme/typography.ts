// Type scale (Blueprint §2.3). Latin: Plus Jakarta Sans. Arabic: IBM Plex Sans Arabic, size +1 and
// line height +4 (the +4 is ours, ADR-009). One font family per weight file, so no fontWeight is set:
// that works on Android without XML font families and stays iOS-safe (PostScript names = file names).
import type { TextStyle } from 'react-native';

export type Script = 'latin' | 'arabic';
export type FontWeight = 400 | 500 | 600 | 700 | 800;

export type TypeVariant =
  | 'display'
  | 'title1'
  | 'title2'
  | 'body'
  | 'bodySmall'
  | 'caption'
  | 'overline';

export const fontFamilies: Record<Script, Record<FontWeight, string>> = {
  latin: {
    400: 'PlusJakartaSans-Regular',
    500: 'PlusJakartaSans-Medium',
    600: 'PlusJakartaSans-SemiBold',
    700: 'PlusJakartaSans-Bold',
    800: 'PlusJakartaSans-ExtraBold',
  },
  // IBM Plex Sans Arabic stops at Bold: 800 maps to Bold.
  arabic: {
    400: 'IBMPlexSansArabic-Regular',
    500: 'IBMPlexSansArabic-Medium',
    600: 'IBMPlexSansArabic-SemiBold',
    700: 'IBMPlexSansArabic-Bold',
    800: 'IBMPlexSansArabic-Bold',
  },
};

interface ScaleEntry {
  size: number;
  lineHeight: number;
  weight: FontWeight;
  letterSpacing?: number;
  uppercase?: boolean;
}

export const typeScale: Record<TypeVariant, ScaleEntry> = {
  display: { size: 32, lineHeight: 38, weight: 800 },
  title1: { size: 22, lineHeight: 28, weight: 800 },
  title2: { size: 18, lineHeight: 24, weight: 700 },
  body: { size: 15, lineHeight: 22, weight: 500 },
  bodySmall: { size: 13, lineHeight: 18, weight: 500 },
  caption: { size: 12, lineHeight: 16, weight: 500 },
  // caps, +6 % letter spacing
  overline: { size: 11, lineHeight: 14, weight: 700, letterSpacing: 11 * 0.06, uppercase: true },
};

export const arabicAdjust = { size: 1, lineHeight: 4 } as const;

export type TypeStyles = Record<TypeVariant, TextStyle>;

export function makeTypeStyles(script: Script): TypeStyles {
  const out = {} as TypeStyles;
  (Object.keys(typeScale) as TypeVariant[]).forEach(variant => {
    const e = typeScale[variant];
    const ar = script === 'arabic';
    out[variant] = {
      fontFamily: fontFamilies[script][e.weight],
      fontSize: e.size + (ar ? arabicAdjust.size : 0),
      lineHeight: e.lineHeight + (ar ? arabicAdjust.lineHeight : 0),
      // Arabic letters must stay joined: no letter spacing, no case change.
      ...(e.letterSpacing && !ar ? { letterSpacing: e.letterSpacing } : null),
      ...(e.uppercase && !ar ? { textTransform: 'uppercase' as const } : null),
    };
  });
  return out;
}

export const typeStyles: Record<Script, TypeStyles> = {
  latin: makeTypeStyles('latin'),
  arabic: makeTypeStyles('arabic'),
};

/** Tabular figures for grades, fees and times. */
export const tabular: TextStyle = { fontVariant: ['tabular-nums'] };

/** Arabic script detection, for mixed text that keeps its own direction and font. */
const ARABIC_RE = /[؀-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-﻿]/;
export function hasArabic(text: string): boolean {
  return ARABIC_RE.test(text);
}
