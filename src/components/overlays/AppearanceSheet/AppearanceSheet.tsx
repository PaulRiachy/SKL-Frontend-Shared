// Appearance picker sheet (prototype `pickAppearance()` S:2137): Light, Dark, System. Device-only, no request.
// Like LanguageSheet: a generic BottomSheet (C43) with ListRows (C31), a check mark on the current choice.
import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme, type AppearancePref } from '../../../theme';
import { ListRow } from '../../data-display/ListRow';
import { Icon } from '../../primitives/Icon';
import { BottomSheet } from '../BottomSheet';
import { useToast } from '../Toast';

const OPTIONS: readonly AppearancePref[] = ['light', 'dark', 'system'];

export interface AppearanceSheetProps {
  visible: boolean;
  onClose: () => void;
  testID?: string;
}

export function AppearanceSheet({ visible, onClose, testID = 'appearanceSheet' }: AppearanceSheetProps) {
  const { appearance, setAppearance } = useTheme();
  const { t } = useTranslation();
  const toast = useToast();

  return (
    <BottomSheet visible={visible} onClose={onClose} title={t('settings.appearance')} testID={testID}>
      <View>
        {OPTIONS.map((option, i) => {
          const label = t(`settings.appearanceValue.${option}`);
          const selected = option === appearance;
          return (
            <ListRow
              key={option}
              title={label}
              trailing={selected ? <Icon name="check" color="accent" /> : undefined}
              onPress={() => {
                onClose();
                if (!selected) {
                  setAppearance(option);
                  toast.show({ tone: 'success', message: t('settings.appearanceSet', { value: label }) });
                }
              }}
              divider={i < OPTIONS.length - 1}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              testID={`${testID}.${option}`}
            />
          );
        })}
      </View>
    </BottomSheet>
  );
}
