// School accent from the CMS (P16, `theme.accentColor` of GET /cms/config). The CMS may set it; without a valid value
// each app keeps its own role colour (student teal, parent coral, teacher indigo, ADR-001). Only `#RRGGBB` is
// accepted; anything else (null, a name, a short hex) leaves the role's colours untouched. The five accent tokens are
// derived from the one hex, keeping the rules of ADR-009/018: text on the accent is white when that reads at 3:1 or
// more (the same bar the role accents meet), otherwise near-black. Dark mode lifts the accent, as the role themes do.
import { contrastRatio } from './contrast';
import type { RoleColors } from './roleThemes';
import type { Appearance } from './tokens';

const HEX = /^#[0-9a-f]{6}$/i;
const WHITE = '#FFFFFF';
const INK = '#0F1417';

export function isValidAccent(value: unknown): value is string {
  return typeof value === 'string' && HEX.test(value);
}

function mix(a: string, b: string, weightOfB: number): string {
  const ch = (hex: string, i: number) => parseInt(hex.slice(i, i + 2), 16);
  const part = (i: number) =>
    Math.round(ch(a, i) * (1 - weightOfB) + ch(b, i) * weightOfB)
      .toString(16)
      .padStart(2, '0');
  return `#${part(1)}${part(3)}${part(5)}`.toUpperCase();
}

/** The light-mode colours the CMS theme editor sets next to the accent (ADR-070). */
export interface BaseColors {
  bg: string;
  surface: string;
  text: string;
}

/** The three together, or null: all must be #RRGGBB and both our text colours must stay readable on the two fills. */
export function validBaseColors(colors: { [K in keyof BaseColors]?: string | null } | null | undefined, muted: string): BaseColors | null {
  const { bg, surface, text } = colors ?? {};
  if (!isValidAccent(bg) || !isValidAccent(surface) || !isValidAccent(text)) {
    return null;
  }
  const readable = [bg, surface].every(fill => contrastRatio(text, fill) >= 4.5 && contrastRatio(muted, fill) >= 3.5);
  return readable ? { bg, surface, text } : null;
}

const onColor = (bg: string) => (contrastRatio(bg, WHITE) >= 3 ? WHITE : INK);

export function accentColors(hex: string, mode: Appearance): RoleColors {
  const fill = hex.toUpperCase();
  if (mode === 'light') {
    return { accent: fill, accentSoft: mix(fill, WHITE, 0.9), onAccent: onColor(fill), accentFill: fill, onAccentFill: onColor(fill) };
  }
  const accent = mix(fill, WHITE, 0.15);
  return { accent, accentSoft: mix(fill, '#0F1417', 0.75), onAccent: INK, accentFill: fill, onAccentFill: onColor(fill) };
}
