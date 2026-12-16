// Role themes (Blueprint §2.1). Only accent, accentSoft, onAccent and the accent-fill pair change per role.
// Dark accents: HSL lightness +8 points, same hue (Blueprint §2.7). onAccent and dark accentSoft are
// not in the blueprint: see DECISIONS.md ADR-009.
import { contrastRatio } from './contrast';
import type { Appearance } from './tokens';

export type Role = 'student' | 'parent' | 'teacher';

export interface RoleColors {
  accent: string;
  accentSoft: string;
  onAccent: string;
  /**
   * Large accent surfaces (ScreenHeader, HomeHero, DrawerHeader, HeroCard, icon buttons on them) and the
   * text/icons on them. Light: = accent / onAccent. Dark: the light accent with white on top, so headers
   * keep white titles and white translucent buttons in dark mode (user design, ADR-018).
   */
  accentFill: string;
  onAccentFill: string;
}

export const roleThemes: Record<Role, Record<Appearance, RoleColors>> = {
  student: {
    light: { accent: '#0F9D8F', accentSoft: '#E6F5F3', onAccent: '#FFFFFF', accentFill: '#0F9D8F', onAccentFill: '#FFFFFF' },
    dark: { accent: '#13C2B1', accentSoft: '#193E3F', onAccent: '#0F1417', accentFill: '#0F9D8F', onAccentFill: '#FFFFFF' },
  },
  parent: {
    light: { accent: '#E8663D', accentSoft: '#FDEEE8', onAccent: '#FFFFFF', accentFill: '#E8663D', onAccentFill: '#FFFFFF' },
    dark: { accent: '#EC8361', accentSoft: '#403331', onAccent: '#0F1417', accentFill: '#E8663D', onAccentFill: '#FFFFFF' },
  },
  teacher: {
    light: { accent: '#5B4BDB', accentSoft: '#EEECFC', onAccent: '#FFFFFF', accentFill: '#5B4BDB', onAccentFill: '#FFFFFF' },
    dark: { accent: '#7A6DE2', accentSoft: '#2B2F48', onAccent: '#0F1417', accentFill: '#5B4BDB', onAccentFill: '#FFFFFF' },
  },
};

/**
 * Subject colours (Blueprint §2.2). The CMS subject list is the source; this map (from the prototypes'
 * SUBJ table) is the fallback when a subject has no colour yet. Used only in SubjectAvatar, progress bars
 * and calendar dots.
 */
export const subjectColors: Record<string, string> = {
  M: '#0F9D8F',
  Ar: '#7C3AED',
  Fr: '#2563EB',
  En: '#6366F1',
  Ph: '#0EA5E9',
  Bi: '#EF4444',
  Hi: '#F59E0B',
  PE: '#10B981',
};

/**
 * Gradebook type tiles (C31, prototype T `typeColor`: quiz indigo, test red, homework sky, exam amber). Taken from
 * the subject palette so they share its contrast rule (onSubjectFor); keys = AssessmentType.
 */
export const assessmentTypeColors = {
  quiz: subjectColors.En,
  test: subjectColors.Bi,
  homework: subjectColors.Ph,
  project: subjectColors.Ar,
  exam: subjectColors.Hi,
} as const;

/** Text on a subject colour. Subject colours don't change in dark mode, so neither does this. */
export const onSubject = '#FFFFFF';
/** Dark text for light subject colours (Hi, PE, Ph…), where white is under 4.5:1 (ADR-015). */
export const onSubjectDark = '#0F1417';

/** The subject-code colour with the higher contrast on `color` (white unless dark text reads better). */
export function onSubjectFor(color: string): string {
  return contrastRatio(onSubjectDark, color) > contrastRatio(onSubject, color) ? onSubjectDark : onSubject;
}

const fallbackCycle = Object.values(subjectColors);

/** CMS colour wins; else the known code; else a stable pick from the palette. */
export function subjectColor(code: string, cmsColor?: string | null): string {
  if (cmsColor) {
    return cmsColor;
  }
  const known = subjectColors[code];
  if (known) {
    return known;
  }
  let hash = 0;
  for (let i = 0; i < code.length; i++) {
    hash = (hash * 31 + code.charCodeAt(i)) % 2147483647;
  }
  return fallbackCycle[hash % fallbackCycle.length];
}
