import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import * as RN from 'react-native';
import { LanguageContext } from '../../i18n/LanguageContext';
import { scriptFor, type Language } from '../../i18n/languages';
import { prefs, prefsStorage } from '../../store/mmkv';
import { ThemeProvider, useTheme, type ThemeContextValue } from '../ThemeProvider';
import type { Role } from '../roleThemes';

let captured: ThemeContextValue | undefined;
function Probe() {
  captured = useTheme();
  return null;
}

async function mount(role: Role = 'student') {
  let r: ReactTestRenderer.ReactTestRenderer | undefined;
  await ReactTestRenderer.act(() => {
    r = ReactTestRenderer.create(
      <ThemeProvider role={role}>
        <Probe />
      </ThemeProvider>,
    );
  });
  return r!;
}

beforeEach(() => {
  prefsStorage.clearAll();
  captured = undefined;
  jest.restoreAllMocks();
});

it('defaults to system and follows the colour scheme', async () => {
  jest.spyOn(RN, 'useColorScheme').mockReturnValue('dark');
  await mount();
  expect(captured!.appearance).toBe('system');
  expect(captured!.mode).toBe('dark');
  expect(captured!.colors.bg).toBe('#0F1417');
});

it('setAppearance persists to MMKV and survives a remount', async () => {
  jest.spyOn(RN, 'useColorScheme').mockReturnValue('light');
  const first = await mount();
  await ReactTestRenderer.act(() => captured!.setAppearance('dark'));
  expect(captured!.isDark).toBe(true);
  expect(prefs.get('appearance')).toBe('dark');
  await ReactTestRenderer.act(() => first.unmount());

  await mount();
  expect(captured!.appearance).toBe('dark');
  expect(captured!.isDark).toBe(true);
});

it('picks the accent for the role', async () => {
  jest.spyOn(RN, 'useColorScheme').mockReturnValue('light');
  await mount('parent');
  expect(captured!.colors.accent).toBe('#E8663D');
  await mount('teacher');
  expect(captured!.colors.accent).toBe('#5B4BDB');
});

class Boundary extends React.Component<{ children: React.ReactNode }, { error?: Error }> {
  state: { error?: Error } = {};
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  render() {
    return this.state.error ? null : this.props.children;
  }
}

it('throws outside the provider', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  let r: ReactTestRenderer.ReactTestRenderer | undefined;
  await ReactTestRenderer.act(() => {
    r = ReactTestRenderer.create(
      <Boundary>
        <Probe />
      </Boundary>,
    );
  });
  const boundary = r!.root.findByType(Boundary).instance as Boundary;
  expect(boundary.state.error?.message).toMatch(/ThemeProvider/);
});

describe('script follows the i18n language (C05)', () => {
  async function mountWith(language: Language) {
    await ReactTestRenderer.act(() => {
      ReactTestRenderer.create(
        <LanguageContext.Provider
          value={{ language, script: scriptFor(language), isRTL: language === 'ar', setLanguage: async () => ({ restarting: false }) }}
        >
          <ThemeProvider role="student" initialAppearance="light">
            <Probe />
          </ThemeProvider>
        </LanguageContext.Provider>,
      );
    });
  }

  it('uses Arabic type (one size larger) for Arabic', async () => {
    await mountWith('ar');
    expect(captured!.script).toBe('arabic');
    await mountWith('fr');
    expect(captured!.script).toBe('latin');
  });

  it('ignores the layout direction when there is no language (Latin default)', async () => {
    Object.defineProperty(RN.I18nManager, 'isRTL', { value: true, configurable: true });
    await mount();
    expect(captured!.script).toBe('latin');
    Object.defineProperty(RN.I18nManager, 'isRTL', { value: false, configurable: true });
  });
});
