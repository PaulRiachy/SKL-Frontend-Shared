// Link materials (prototype `openLinkItem` @1544): a sheet, not the viewer. The title, "External link", the URL
// (LTR), the school's note, then Open link (records the view, spec #80 "link: on tap") and Close.
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { MaterialItem } from '../../../api/types/materials';
import { BottomSheet } from '../../../components/overlays/BottomSheet';
import { useToast } from '../../../components/overlays/Toast';
import { Button } from '../../../components/primitives/Button';
import { Icon } from '../../../components/primitives/Icon';
import { Text } from '../../../components/primitives/Text';
import { isoLTR } from '../../../i18n/isoLTR';
import { openExternal } from '../../../services/openExternal';
import { useTheme } from '../../../theme';

export interface LinkSheetProps {
  item: MaterialItem | null;
  onClose: () => void;
  /** Called when the user opens the link (mark viewed). */
  onOpened: (item: MaterialItem) => void;
}

export function LinkSheet({ item, onClose, onOpened }: LinkSheetProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const toast = useToast();
  const url = item?.url ?? '';
  return (
    <BottomSheet
      visible={!!item}
      onClose={onClose}
      title={item?.title}
      testID="materials.link"
      footer={
        <View style={{ gap: theme.space[2] }}>
          <Button
            label={t('materials.openLink')}
            icon="external-link"
            onPress={() => {
              if (!item) {
                return;
              }
              onOpened(item);
              onClose();
              toast.show({ tone: 'info', message: t('materials.openingLink') });
              openExternal(url).catch(() => toast.show({ tone: 'error', message: t('errors.UNKNOWN') }));
            }}
            testID="materials.link.open"
          />
          <Button label={t('common.close')} variant="secondary" onPress={onClose} testID="materials.link.cancel" />
        </View>
      }
    >
      <View style={{ gap: theme.space[3] }}>
        <View style={[styles.row, { gap: theme.space[2] }]}>
          <Icon name="link" color="accent" />
          <Text variant="bodySmall" color="textMuted">
            {t('materials.linkTitle')}
          </Text>
        </View>
        <View style={{ gap: theme.space[1], padding: theme.space[3], borderRadius: theme.radius.input, backgroundColor: theme.colors.bg }}>
          <Text variant="caption" weight={700} color="textMuted">
            {t('materials.linkUrl')}
          </Text>
          <Text variant="bodySmall" color="accent" selectable testID="materials.link.url">
            {isoLTR(url)}
          </Text>
        </View>
        <Text variant="bodySmall" color="textMuted">
          {t('materials.linkNote')}
        </Text>
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
});
