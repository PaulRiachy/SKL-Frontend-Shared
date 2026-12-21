// ADR-070: CMS colours. Unreadable or incomplete sets keep our own.
import { buildTheme } from '../ThemeProvider';
import { validBaseColors } from '../accentOverride';
import { palette } from '../tokens';

const muted = palette.light.textMuted;

it('takes background, surface and text together, in light mode only', () => {
  const base = validBaseColors({ bg: '#f8fafc', surface: '#ffffff', text: '#0f172a' }, muted);
  expect(buildTheme('student', 'light', 'latin', null, base).colors).toMatchObject({ bg: '#f8fafc', text: '#0f172a' });
  expect(buildTheme('student', 'dark', 'latin', null, base).colors.bg).toBe(palette.dark.bg);
});

it('ignores an unreadable, incomplete or invalid set', () => {
  expect(validBaseColors({ bg: '#111111', surface: '#ffffff', text: '#0f172a' }, muted)).toBeNull();
  expect(validBaseColors({ bg: '#f8fafc', surface: '#ffffff', text: '#eeeeee' }, muted)).toBeNull();
  expect(validBaseColors({ bg: '#f8fafc', surface: '#ffffff' }, muted)).toBeNull();
  expect(validBaseColors({ bg: 'white', surface: '#ffffff', text: '#0f172a' }, muted)).toBeNull();
});
