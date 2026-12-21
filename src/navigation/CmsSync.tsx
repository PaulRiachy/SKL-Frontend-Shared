// Applies what the CMS saved for this app's role (P16, ADR-070): colours, texts and the school name. The stored config
// shows at once on a cold start. Menus read the same config through `normalizeCmsConfig`.
// - Signed in: `GET /cms/config`, asked again when the app comes back to the front.
// - Signed out: the role's own colours; the sign-in texts of the last session and the public school name.
import { useEffect, useMemo } from 'react';
import { AppState } from 'react-native';
import { useAuth } from '../auth/AuthProvider';
import { useCmsConfig, usePublicConfig } from '../features/config/api';
import { schoolNameOf, signInTexts, textOverrides, withSchoolName } from '../features/config/cmsTexts';
import { setTextOverrides, type TextOverrides } from '../i18n/cmsOverlay';
import type { Language } from '../i18n/languages';
import { useLanguage } from '../i18n/I18nProvider';
import { prefs } from '../store/mmkv';
import { useTheme, type Role } from '../theme';

/** Coming back within this time doesn't ask again. */
const RECHECK_AFTER_MS = 15_000;

type SavedTexts = Partial<Record<Language, TextOverrides>>;

function savedTexts(): SavedTexts {
  try {
    return JSON.parse(prefs.get('cmsSignInTexts') ?? '{}') as SavedTexts;
  } catch {
    return {};
  }
}

export function CmsSync({ role }: { role: Role }) {
  const { state } = useAuth();
  const { language } = useLanguage();
  const { setAccentOverride, setBaseOverride } = useTheme();
  const signedIn = state.status === 'signedIn';
  const cms = useCmsConfig(role, language, { enabled: signedIn });
  const publicConfig = usePublicConfig({ enabled: state.status === 'signedOut' });
  const config = signedIn ? cms.data : undefined;

  const accent = config?.theme.accentColor ?? config?.theme.accent ?? config?.school.accentColor;
  const { background: bg, surface, text } = config?.theme ?? {};
  useEffect(() => {
    setAccentOverride(accent);
  }, [accent, setAccentOverride]);
  useEffect(() => {
    setBaseOverride({ bg, surface, text });
  }, [bg, surface, text, setBaseOverride]);

  const labels = config?.labels;
  const texts = useMemo(() => (labels ? textOverrides(role, language, labels) : undefined), [role, language, labels]);
  useEffect(() => {
    if (texts) {
      prefs.set('cmsSignInTexts', JSON.stringify({ ...savedTexts(), [language]: signInTexts(texts) }));
    }
  }, [texts, language]);

  const school = config
    ? schoolNameOf(config.school, language)
    : schoolNameOf(publicConfig.data?.school ?? { schoolName: publicConfig.data?.schoolName }, language);
  useEffect(() => {
    setTextOverrides(language, withSchoolName(texts ?? savedTexts()[language] ?? {}, school));
  }, [texts, school, language]);

  const { dataUpdatedAt, refetch } = cms;
  useEffect(() => {
    if (!signedIn) {
      return undefined;
    }
    const sub = AppState.addEventListener('change', next => {
      if (next === 'active' && Date.now() - dataUpdatedAt > RECHECK_AFTER_MS) {
        refetch();
      }
    });
    return () => sub.remove();
  }, [signedIn, dataUpdatedAt, refetch]);
  return null;
}
