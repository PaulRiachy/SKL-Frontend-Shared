// "Preferences" (Language, Appearance) of Settings (#35) and Profile (#33), with their sheets. Device-only:
// nothing is sent (spec #35 "Decided"). The language is shown in its own name, never translated.
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SettingsGroup } from '../../../components/domain/SettingsGroup';
import { AppearanceSheet } from '../../../components/overlays/AppearanceSheet';
import { LanguageSheet } from '../../../components/overlays/LanguageSheet';
import { useLanguage } from '../../../i18n/I18nProvider';
import { useTheme } from '../../../theme';

/** `testID`: `<screen>.preferences`. */
export function PreferencesGroup({ testID }: { testID: string }) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { appearance } = useTheme();
  const [open, setOpen] = useState<'language' | 'appearance' | null>(null);
  return (
    <>
      <SettingsGroup
        label={t('settings.preferences')}
        testID={testID}
        rows={[
          {
            kind: 'link',
            key: 'language',
            label: t('settings.language'),
            icon: 'globe',
            value: t(`common.language.${language}`),
            onPress: () => setOpen('language'),
          },
          {
            kind: 'link',
            key: 'appearance',
            label: t('settings.appearance'),
            icon: 'sun',
            value: t(`settings.appearanceValue.${appearance}`),
            onPress: () => setOpen('appearance'),
          },
        ]}
      />
      <LanguageSheet visible={open === 'language'} onClose={() => setOpen(null)} testID={`${testID}.languageSheet`} />
      <AppearanceSheet visible={open === 'appearance'} onClose={() => setOpen(null)} testID={`${testID}.appearanceSheet`} />
    </>
  );
}
