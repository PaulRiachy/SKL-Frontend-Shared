import { accentColors, isValidAccent } from '../accentOverride';
import { contrastRatio } from '../contrast';
import { buildTheme } from '../ThemeProvider';
import { roleThemes } from '../roleThemes';

describe('accent override (P16)', () => {
  it('accepts only #RRGGBB', () => {
    expect(isValidAccent('#1A73E8')).toBe(true);
    for (const bad of ['blue', '#fff', '1A73E8', '#GG0000', '', null, undefined, 12]) {
      expect(isValidAccent(bad)).toBe(false);
    }
  });
  it('light: accent is the hex, text on it reads at 3:1 or more', () => {
    for (const hex of ['#1A73E8', '#FFE600', '#0F9D8F', '#222222']) {
      const c = accentColors(hex, 'light');
      expect(c.accent).toBe(hex.toUpperCase());
      expect(contrastRatio(c.accentFill, c.onAccentFill)).toBeGreaterThanOrEqual(3);
    }
  });
  it('dark: accent is lifted and keeps dark text on it', () => {
    const c = accentColors('#1A73E8', 'dark');
    expect(c.accent).not.toBe('#1A73E8');
    expect(c.accentFill).toBe('#1A73E8');
    expect(contrastRatio(c.accent, c.onAccent)).toBeGreaterThanOrEqual(4.5);
  });
  it('without a valid CMS value every role keeps its own colours', () => {
    for (const role of ['student', 'parent', 'teacher'] as const) {
      for (const none of [null, undefined, 'coral', '#fff']) {
        expect(buildTheme(role, 'light', 'latin', none).colors.accent).toBe(roleThemes[role].light.accent);
        expect(buildTheme(role, 'dark', 'latin', none).colors.accent).toBe(roleThemes[role].dark.accent);
      }
    }
    expect(buildTheme('parent', 'light', 'latin', '#1A73E8').colors.accent).toBe('#1A73E8');
  });
});
