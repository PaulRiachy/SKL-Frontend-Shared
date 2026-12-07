// Stand-in for drawer screens that later cards build (C08). Shows the CMS label and "coming soon".
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Text } from '../components/primitives/Text';
import { useCmsConfig } from '../features/config/api';
import { useRole } from '../hooks/useRole';
import { useLanguage } from '../i18n/I18nProvider';
import { useTheme } from '../theme';
import { labelForKey } from './drawerModel';

export function createPlaceholderScreen(key: string): React.ComponentType {
  function Placeholder() {
    const theme = useTheme();
    const { t } = useTranslation();
    const role = useRole();
    const { language } = useLanguage();
    const cms = useCmsConfig(role, language);
    return (
      <View
        testID={`${key}.placeholder`}
        style={[styles.root, { backgroundColor: theme.colors.bg, padding: theme.space.screenPadding, gap: theme.space[2] }]}
      >
        <Text variant="title2" align="center">
          {labelForKey(cms.data, key) ?? key}
        </Text>
        <Text variant="bodySmall" color="textMuted" align="center">
          {t('placeholder.body')}
        </Text>
      </View>
    );
  }
  Placeholder.displayName = `Placeholder(${key})`;
  return Placeholder;
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
