// Language picker sheet (prototype `pickLanguage()`): sign-in language chip and the Home hero button.
// No catalogue id: a generic BottomSheet (C43) with ListRows (C31). Each language is shown in its own
// name. Switching to or from Arabic restarts the app to flip the layout (common.language.restartNotice).
// In an RTL layout, English and French rows keep their own left-to-right layout (name on the left).
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../../../i18n/I18nProvider';
import { LANGUAGES, isRTLLanguage, type Language } from '../../../i18n/languages';
import { useTheme } from '../../../theme';
import { ListRow } from '../../data-display/ListRow';
import { Icon } from '../../primitives/Icon';
import { Text } from '../../primitives/Text';
import { BottomSheet } from '../BottomSheet';

export interface LanguageSheetProps {
  visible: boolean;
  onClose: () => void;
  testID?: string;
}

export function LanguageSheet({ visible, onClose, testID = 'languageSheet' }: LanguageSheetProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { language, isRTL, setLanguage } = useLanguage();

  const choose = async (lang: Language) => {
    onClose();
    if (lang !== language) {
      await setLanguage(lang);
    }
  };

  return (
    <BottomSheet visible={visible} onClose={onClose} title={t('common.language.title')} testID={testID}>
      <View style={{ gap: theme.space[2] }}>
        {LANGUAGES.map((lang, i) => (
          <View key={lang} style={isRTL && !isRTLLanguage(lang) ? styles.ltr : null} testID={`${testID}.${lang}.row`}>
          <ListRow
            title={t(`common.language.${lang}`)}
            trailing={lang === language ? <Icon name="check" color="accent" /> : undefined}
            onPress={() => {
              choose(lang);
            }}
            divider={i < LANGUAGES.length - 1}
            accessibilityLabel={
              lang === language ? `${t(`common.language.${lang}`)}, ${t('common.selected')}` : t(`common.language.${lang}`)
            }
            testID={`${testID}.${lang}`}
          />
          </View>
        ))}
        <Text variant="caption" color="textMuted">
          {t('common.language.restartNotice')}
        </Text>
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  ltr: { direction: 'ltr' },
});
